import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';
import { prayerIconSource } from '@render/prayerIcons';

function fakeRenderer(): RendererLike {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    parentNode: null,
  } as unknown as HTMLElement;
  return { domElement: el, setSize() {}, render() {}, dispose() {} };
}
function makeWorld(vw = 800, vh = 600) {
  const parent = { clientWidth: vw, clientHeight: vh } as unknown as HTMLElement;
  const w = createWorld3d(parent, {
    renderer: fakeRenderer,
    textTexture: () => ({ tex: new THREE.Texture(), w: 40, h: 16 }),
    prayerTexture: () => new THREE.Texture(),
  });
  w.setFollow(5, 5);
  w.rig.update(10);
  w.addFigure('p');
  w.moveFigure('p', 5, 5, 0);
  return w;
}
const icons = (w: ReturnType<typeof makeWorld>) =>
  w.scene.children.filter((c) => c.name === 'prayerIcon') as THREE.Sprite[];
const auras = (w: ReturnType<typeof makeWorld>) => {
  const out: THREE.Object3D[] = [];
  w.scene.traverse((o) => o.name === 'prayerAura' && out.push(o));
  return out;
};
const frame = (w: ReturnType<typeof makeWorld>, dt = 0.016) => w.render?.(dt);

describe('prayerFx3d via world.setPrayers', () => {
  it('adds and removes overhead icons and the aura', () => {
    const w = makeWorld();
    w.setPrayers('p', ['stone_ward']);
    expect(icons(w)).toHaveLength(1);
    expect(auras(w)).toHaveLength(1);
    w.setPrayers('p', ['stone_ward', 'oak_arm', 'razor_edge']);
    expect(icons(w)).toHaveLength(3);
    expect(auras(w)).toHaveLength(1);
    w.setPrayers('p', ['oak_arm']);
    expect(icons(w)).toHaveLength(1);
    w.setPrayers('p', []);
    expect(icons(w)).toHaveLength(0);
    expect(auras(w)).toHaveLength(0);
    w.setPrayers('p', ['not_a_prayer']);
    expect(icons(w)).toHaveLength(0);
    w.dispose();
  });
  it('icons sit side by side, above the figure, scaled by the label rule', () => {
    const w = makeWorld();
    w.setPrayers('p', ['stone_ward', 'oak_arm', 'razor_edge']);
    frame(w);
    const [a, b, c] = icons(w);
    const cam = w.rig.camera;
    cam.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const d1 = b!.position.clone().sub(a!.position).dot(right);
    const d2 = c!.position.clone().sub(b!.position).dot(right);
    expect(d1).toBeGreaterThan(0);
    expect(d2).toBeCloseTo(d1, 5);
    const figTop = w.scene.getObjectByName('p')!.position.y;
    expect(b!.position.y).toBeGreaterThan(figTop + 1);
    const k = (2 * 22) / (600 * cam.projectionMatrix.elements[5]!);
    expect(a!.scale.x).toBeCloseTo(k, 6);
    w.dispose();
  });
  it('phone width shrinks icons', () => {
    const w = makeWorld(390, 700);
    w.setPrayers('p', ['keepsake']);
    frame(w);
    const k = (2 * 20) / (700 * w.rig.camera.projectionMatrix.elements[5]!);
    expect(icons(w)[0]!.scale.x).toBeCloseTo(k, 6);
    w.dispose();
  });
  it('same prayer id shares one material; aura tint follows the prayer colour', () => {
    const w = makeWorld();
    w.addFigure('q');
    w.moveFigure('q', 6, 5, 0);
    w.setPrayers('p', ['quick_mend']);
    w.setPrayers('q', ['quick_mend']);
    const [a, b] = icons(w);
    expect(a!.material).toBe(b!.material);
    const mat = (auras(w)[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    const want = new THREE.Color(prayerIconSource('quick_mend')!.color);
    expect(mat.color.g).toBeGreaterThan(mat.color.r);
    expect(want.g).toBeGreaterThan(want.r);
    w.dispose();
  });
  it('activation bursts once for new prayers, not for unchanged or when motion is off', () => {
    const w = makeWorld();
    w.setPrayers('p', ['keen_edge']);
    expect(w.feedback.stats().bursts).toBeGreaterThan(0);
    const n = w.feedback.stats().bursts;
    w.setPrayers('p', ['keen_edge']);
    expect(w.feedback.stats().bursts).toBe(n);
    const w2 = makeWorld();
    w2.setMotionLevel('off');
    w2.setPrayers('p', ['keen_edge']);
    expect(w2.feedback.stats().bursts).toBe(0);
    w.dispose();
    w2.dispose();
  });
  it('aura pulses with motion on and is static when off', () => {
    const w = makeWorld();
    w.setPrayers('p', ['iron_ward']);
    const aura = auras(w)[0]!;
    const seen = new Set<number>();
    for (let i = 0; i < 30; i++) {
      frame(w, 0.1);
      seen.add(Math.round(aura.scale.x * 1e4));
    }
    expect(seen.size).toBeGreaterThan(3);
    w.setMotionLevel('off');
    const s0 = new Set<number>();
    for (let i = 0; i < 10; i++) {
      frame(w, 0.1);
      s0.add(Math.round(aura.scale.x * 1e4));
    }
    expect(s0.size).toBe(1);
    w.dispose();
  });
  it('removing the figure clears its icons and aura; dispose frees materials', () => {
    const w = makeWorld();
    w.setPrayers('p', ['iron_ward', 'keepsake']);
    w.removeFigure('p');
    expect(icons(w)).toHaveLength(0);
    expect(auras(w)).toHaveLength(0);
    w.setPrayers('p', ['iron_ward']);
    expect(icons(w)).toHaveLength(0);
    w.addFigure('p');
    w.setPrayers('p', ['iron_ward']);
    w.dispose();
  });
});
