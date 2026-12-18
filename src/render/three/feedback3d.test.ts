import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';
import { CLICK_LIFE, FLOAT_LIFE, MAX_FLOATS } from './feedback3d';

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
});
