import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';
import { MINIMAP_MAX_PX } from './minimap3d';

const W = 800;
const H = 600;

interface Seen {
  cam: THREE.OrthographicCamera | null;
  visible: Record<string, boolean>;
  roofOpacity: number;
  fog: boolean;
  rtSize: number;
  calls: number;
  sprites: number;
}
function setup() {
  const seen: Seen = {
    cam: null,
    visible: {},
    roofOpacity: -1,
    fog: true,
    rtSize: 0,
    calls: 0,
    sprites: 0,
  };
  let sceneRef: THREE.Scene | null = null;
  let rt: THREE.WebGLRenderTarget | null = null;
  const renderer = (): RendererLike => ({
    domElement: {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
      parentNode: null,
    } as unknown as HTMLElement,
    setSize() {},
    dispose() {},
    setRenderTarget: (t) => {
      rt = t;
    },
    readRenderTargetPixels: () => {},
    render(scene, camera) {
      sceneRef = scene;
      if (!rt) return;
      seen.calls++;
      seen.cam = camera as THREE.OrthographicCamera;
      seen.rtSize = rt.width;
      seen.fog = !!scene.fog;
      seen.sprites = 0;
      scene.traverse((o) => {
        if ((o as THREE.Sprite).isSprite && o.visible) seen.sprites++;
        if (o.name) seen.visible[o.name] = o.visible;
      });
      const roof = scene.getObjectByName('roof_probe') as THREE.Mesh | undefined;
      if (roof) seen.roofOpacity = (roof.material as THREE.Material).opacity;
    },
  });
  const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
  const w = createWorld3d(parent, { renderer, chunkSize: 4, textTexture: () => fakeTex() });
  const canvas = { width: 0, height: 0, getContext: () => ({ putImageData() {} }) };
  return { w, seen, canvas, scene: () => sceneRef };
}
function fakeTex() {
  return { tex: new THREE.Texture(), aspect: 1 } as unknown as ReturnType<
    NonNullable<Parameters<typeof createWorld3d>[1]>['textTexture'] & object
  >;
}

describe('world3d.renderMinimap', () => {
  it('uses an orthographic camera straight down over the follow target with the radius extent', () => {
    const { w, seen, canvas } = setup();
    w.setFollow(10, 20);
    w.renderMinimap(canvas, { radiusTiles: 12, sizePx: 128, rotateWithCamera: false });
    const c = seen.cam!;
    expect(c.isOrthographicCamera).toBe(true);
    expect(c.position.x).toBeCloseTo(10.5);
    expect(c.position.z).toBeCloseTo(20.5);
    expect(c.position.y).toBeGreaterThan(20);
    expect(c.right - c.left).toBeCloseTo(24);
    expect(c.top - c.bottom).toBeCloseTo(24);
    const dir = new THREE.Vector3();
    c.getWorldDirection(dir);
    expect(dir.y).toBeCloseTo(-1);
    expect(seen.fog).toBe(false);
  });

  it('north is up unless rotating; rotating applies the camera yaw', () => {
    const { w, seen, canvas } = setup();
    w.setFollow(5, 5);
    w.rotate(0.7);
    const fixed = w.renderMinimap(canvas, { radiusTiles: 8, sizePx: 64, rotateWithCamera: false });
    expect(fixed).toBe(0);
    expect(w.minimapYaw()).toBe(0);
    expect(seen.cam!.up.x).toBeCloseTo(0);
    expect(seen.cam!.up.z).toBeCloseTo(-1);
    const yaw = w.renderMinimap(canvas, { radiusTiles: 8, sizePx: 64, rotateWithCamera: true });
    expect(yaw).toBeCloseTo(w.rig.yaw);
    expect(w.minimapYaw()).toBeCloseTo(w.rig.yaw);
    expect(seen.cam!.up.x).toBeCloseTo(-Math.sin(w.rig.yaw));
    expect(seen.cam!.up.z).toBeCloseTo(-Math.cos(w.rig.yaw));
  });

  it('hides labels and figures during the pass and restores them after', () => {
    const { w, seen, canvas, scene } = setup();
    w.addFigure('npc1');
    w.addMonster('rat1', 'rat', 3, 3);
    w.setLabel('npc1', 'Bob');
    w.showClickMarker(2, 2, 'walk');
    w.render(1 / 60);
    const sprites: THREE.Object3D[] = [];
    scene()!.traverse((o) => {
      if ((o as THREE.Sprite).isSprite && o.visible) sprites.push(o);
    });
    expect(sprites.length).toBeGreaterThan(0);
    w.renderMinimap(canvas, { radiusTiles: 8, sizePx: 64, rotateWithCamera: true });
    expect(seen.sprites).toBe(0);
    expect(seen.visible['npc1']).toBe(false);
    expect(seen.visible['rat1']).toBe(false);
    for (const s of sprites) expect(s.visible).toBe(true);
    expect(scene()!.getObjectByName('npc1')!.visible).toBe(true);
    expect(scene()!.getObjectByName('rat1')!.visible).toBe(true);
    expect(scene()!.fog).not.toBeNull();
  });

  it('caps the render target size', () => {
    const { w, seen, canvas } = setup();
    w.renderMinimap(canvas, { radiusTiles: 8, sizePx: 4000, rotateWithCamera: false });
    expect(seen.rtSize).toBe(MINIMAP_MAX_PX);
    expect(canvas.width).toBe(0); // no ImageData in node: copy skipped, no crash
  });
});
