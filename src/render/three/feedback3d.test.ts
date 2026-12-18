import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';
import {
  CLICK_LIFE,
  FLOAT_LIFE,
  MAX_FLOATS,
  SPLAT_FAN_PX,
  SPLAT_FILL,
  SPLAT_LIFE,
  canvasTextTexture,
  createFeedback3d,
} from './feedback3d';

function fakeRenderer(): RendererLike {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    parentNode: null,
  } as unknown as HTMLElement;
  return { domElement: el, setSize() {}, render() {}, dispose() {} };
}
let made = 0;
let parentEl: { clientWidth: number; clientHeight: number };
function makeWorld(vw = 800, vh = 600) {
  made = 0;
  const parent = { clientWidth: vw, clientHeight: vh } as unknown as HTMLElement;
  parentEl = parent as unknown as typeof parentEl;
  const w = createWorld3d(parent, {
    renderer: fakeRenderer,
    textTexture: () => {
      made++;
      return { tex: new THREE.Texture(), w: 40, h: 16 };
    },
  });
  w.setFollow(5, 5);
  w.rig.update(10);
  w.addFigure('p');
  w.moveFigure('p', 5, 5, 0);
  return w;
}
const sprites = (w: ReturnType<typeof makeWorld>) =>
  w.scene.children.filter((c): c is THREE.Sprite => c instanceof THREE.Sprite);
const rings = (w: ReturnType<typeof makeWorld>) =>
  w.scene.children.filter(
    (c) => c instanceof THREE.Mesh && c.geometry instanceof THREE.RingGeometry,
  );

describe('feedback3d', () => {
  it('label sprite is created, cached per text, updated and removed', () => {
    const w = makeWorld();
    w.setLabel('p', 'Bob');
    w.setLabel('p', 'Bob');
    expect(sprites(w)).toHaveLength(1);
    expect(made).toBe(1);
    w.addFigure('q');
    w.moveFigure('q', 6, 5, 0);
    w.setLabel('q', 'Bob');
    expect(made).toBe(1);
    w.setLabel('p', 'Alice', { color: '#ff0' });
    expect(made).toBe(2);
    w.render();
    expect(sprites(w).find((s) => s.visible)).toBeTruthy();
    w.setLabel('p', null);
    expect(sprites(w)).toHaveLength(1);
  });
  it('label is hidden when behind the camera / off-screen', () => {
    const w = makeWorld();
    w.addFigure('far');
    w.moveFigure('far', 5, 300, 0);
    w.setLabel('far', 'Far');
    w.render();
    expect(sprites(w)[0]!.visible).toBe(false);
  });
  it('click marker fades out and is removed after its time', () => {
    const w = makeWorld();
    w.showClickMarker(5, 5, 'walk');
    w.render(CLICK_LIFE / 2);
    const m = rings(w)[0] as THREE.Mesh;
    expect(m.visible).toBe(true);
    expect((m.material as THREE.MeshBasicMaterial).opacity).toBeLessThan(0.8);
    expect((m.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xffee33);
    w.render(CLICK_LIFE);
    expect(m.visible).toBe(false);
    expect(w.feedback.stats().markers).toBe(0);
  });
  it('floatText is pooled and rises over frames', () => {
    const w = makeWorld();
    w.floatText('p', '12', '#fff');
    w.render(0.1);
    const s = sprites(w)[0]!;
    const y0 = s.position.y;
    w.render(0.4);
    expect(s.position.y).toBeGreaterThan(y0);
    w.render(FLOAT_LIFE);
    expect(s.visible).toBe(false);
    w.floatText('p', '13');
    expect(sprites(w)).toHaveLength(1);
    for (let i = 0; i < MAX_FLOATS + 10; i++) w.floatText('p', String(i));
    expect(sprites(w).length).toBeLessThanOrEqual(MAX_FLOATS);
  });
  it('simultaneous floats on one id stack apart', () => {
    const w = makeWorld();
    w.floatText('p', '1');
    w.floatText('p', '2');
    w.render(0.1);
    const [a, b] = sprites(w);
    expect(Math.abs(a!.position.y - b!.position.y)).toBeGreaterThan(0.2);
  });
  it('motion off keeps float text still', () => {
    const w = makeWorld();
    w.setMotionLevel('off');
    w.floatText('p', '5');
    w.render(0.1);
    const s = sprites(w)[0]!;
    const y0 = s.position.y;
    w.render(0.5);
    expect(s.position.y).toBe(y0);
    expect((s.material as THREE.SpriteMaterial).opacity).toBeLessThanOrEqual(1);
  });
  it('burst spawns pooled particles, skipped when motion off', () => {
    const w = makeWorld();
    w.setMotionLevel('off');
    w.burst('p', 0xffd700);
    expect(w.feedback.stats().bursts).toBe(0);
    w.setMotionLevel('on');
    w.burst('p', 0xffd700);
    expect(w.feedback.stats().bursts).toBeGreaterThan(0);
    w.render(1);
    expect(w.feedback.stats().bursts).toBe(0);
    const n = w.scene.children.length;
    w.burst('p', 0xffd700);
    expect(w.scene.children.length).toBe(n);
  });
  describe('text size in CSS px', () => {
    // fake textures are 40x16 CSS px authored for the desktop size (label 13, float 15)
    const cssH = (w: ReturnType<typeof makeWorld>, s: THREE.Sprite) =>
      (s.scale.y * w.rig.camera.projectionMatrix.elements[5]! * parentEl.clientHeight) / 2;
    it('nameplate is ~11-12 px on a 390x844 phone and 13 px on 1280x800', () => {
      const phone = makeWorld(390, 844);
      phone.setLabel('p', 'You');
      phone.render();
      const fontPhone = cssH(phone, sprites(phone)[0]!) / (16 / 13);
      expect(fontPhone).toBeGreaterThanOrEqual(11);
      expect(fontPhone).toBeLessThanOrEqual(12);
      const desk = makeWorld(1280, 800);
      desk.setLabel('p', 'You');
      desk.render();
      expect(cssH(desk, sprites(desk)[0]!) / (16 / 13)).toBeCloseTo(13, 1);
    });
    it('float text is 13 px phone / 15 px desktop and resize updates it', () => {
      const w = makeWorld(390, 844);
      w.floatText('p', '7');
      w.render(0.1);
      const s = sprites(w)[0]!;
      expect(cssH(w, s) / (16 / 15)).toBeCloseTo(13, 1);
      parentEl.clientWidth = 1280;
      parentEl.clientHeight = 800;
      w.resize();
      w.render(0.1);
      expect(cssH(w, s) / (16 / 15)).toBeCloseTo(15, 1);
    });
    it('label rests above the anchor instead of centring on it', () => {
      const w = makeWorld(390, 844);
      w.setLabel('p', 'You');
      expect(sprites(w)[0]!.center.y).toBe(0);
    });
  });

  describe('splat floats', () => {
    function rig(vw = 1280, vh = 800) {
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(30, vw / vh, 0.1, 100);
      cam.position.set(5, 8, 12);
      cam.lookAt(5, 1, 5);
      cam.updateMatrixWorld(true);
      const calls: Array<{ text: string; color: string; splat?: string }> = [];
      const fb = createFeedback3d(
        scene,
        (_id, out) => (out.set(5, 1.2, 5), true),
        (text, color, splat) => {
          calls.push({ text, color, splat });
          return { tex: new THREE.Texture(), w: 28, h: 28 };
        },
      );
      const sp = () => scene.children.filter((c): c is THREE.Sprite => c instanceof THREE.Sprite);
      return { fb, cam, calls, sp, vw, vh };
    }
    it('requests a disc texture for hit vs miss; plain floats get none', () => {
      const r = rig();
      r.fb.floatText('p', '7', '#fff', { splat: 'hit' });
      r.fb.floatText('p', '0', '#fff', { splat: 'miss' });
      r.fb.floatText('p', '+5', '#0f0');
      expect(r.calls.map((c) => c.splat)).toEqual(['hit', 'miss', undefined]);
      expect(SPLAT_FILL.hit).toBe('#d42a2a');
      expect(SPLAT_FILL.miss).toBe('#2f6fe0');
      expect(r.fb.stats().textures).toBe(3);
      r.fb.floatText('p', '7', '#fff', { splat: 'hit' });
      expect(r.calls).toHaveLength(3); // cached
    });
    it('canvas draws a filled disc in the hit / miss colour behind the number', () => {
      const fills: string[] = [];
      let arcs = 0;
      const ctx = {
        measureText: () => ({ width: 10 }),
        beginPath() {},
        arc() {
          arcs++;
        },
        fill() {
          fills.push(this.fillStyle);
        },
        stroke() {},
        strokeText() {},
        fillText() {
          fills.push(this.fillStyle);
        },
        fillStyle: '',
      };
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
      try {
        canvasTextTexture('9', '#fff', 15, 'hit');
        canvasTextTexture('0', '#fff', 15, 'miss');
      } finally {
        vi.unstubAllGlobals();
      }
      expect(arcs).toBe(2);
      expect(fills).toEqual(['#d42a2a', '#ffffff', '#2f6fe0', '#ffffff']);
    });
    it('rapid splats on one target fan out sideways, XP floats still stack', () => {
      const r = rig();
      for (let i = 0; i < 4; i++) r.fb.floatText('p', String(i), '#fff', { splat: 'hit' });
      r.fb.update(0.5, 'on', r.cam, r.vh, r.vw);
      const xs = r.sp().map((s) => s.position.clone().project(r.cam).x * (r.vw / 2));
      const px = xs.map((x) => x - xs[0]!);
      SPLAT_FAN_PX.slice(0, 4).forEach((want, i) => expect(px[i]).toBeCloseTo(want, 0));
      const ys = r.sp().map((s) => s.position.y);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.05);
      const r2 = rig();
      r2.fb.floatText('p', '1', '#0f0');
      r2.fb.floatText('p', '2', '#0f0');
      r2.fb.update(0.1, 'on', r2.cam, r2.vh, r2.vw);
      const [a, b] = r2.sp();
      expect(Math.abs(a!.position.y - b!.position.y)).toBeGreaterThan(0.2);
      expect(a!.position.x).toBeCloseTo(b!.position.x);
    });
    it('pops in, holds, fades; motion off skips pop and rise', () => {
      const r = rig();
      r.fb.floatText('p', '5', '#fff', { splat: 'hit' });
      const s = r.sp()[0]!;
      r.fb.update(0.01, 'on', r.cam, r.vh, r.vw);
      const big = s.scale.y;
      r.fb.update(0.3, 'on', r.cam, r.vh, r.vw);
      const settled = s.scale.y;
      expect(big / settled).toBeGreaterThan(1.2);
      expect((s.material as THREE.SpriteMaterial).opacity).toBe(1);
      r.fb.update(0.4, 'on', r.cam, r.vh, r.vw); // age 0.71
      expect((s.material as THREE.SpriteMaterial).opacity).toBeLessThan(1);
      r.fb.update(SPLAT_LIFE, 'on', r.cam, r.vh, r.vw);
      expect(s.visible).toBe(false);
      const o = rig();
      o.fb.floatText('p', '5', '#fff', { splat: 'hit' });
      const so = o.sp()[0]!;
      o.fb.update(0.01, 'off', o.cam, o.vh, o.vw);
      const y0 = so.position.y;
      const k0 = so.scale.y;
      o.fb.update(0.3, 'off', o.cam, o.vh, o.vw);
      expect(so.position.y).toBe(y0);
      expect(so.scale.y).toBeCloseTo(k0, 8);
    });
  });
});
