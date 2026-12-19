import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';

function fakeRenderer(): RendererLike {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    parentNode: null,
  } as unknown as HTMLElement;
  return { domElement: el, setSize() {}, render() {}, dispose() {} };
}
function makeWorld() {
  const parent = { clientWidth: 800, clientHeight: 600 } as unknown as HTMLElement;
  const w = createWorld3d(parent, {
    renderer: fakeRenderer,
    textTexture: () => ({ tex: new THREE.Texture(), w: 40, h: 16 }),
    prayerTexture: () => new THREE.Texture(),
    markerTexture: () => new THREE.Texture(),
  });
  w.setFollow(5, 5);
  w.rig.update(10);
  w.addFigure('n');
  w.moveFigure('n', 5, 5, 0);
  return w;
}
const marks = (w: ReturnType<typeof makeWorld>) =>
  w.scene.children.filter((c) => c.name === 'npcMarker') as THREE.Sprite[];

describe('world.setNpcMarker', () => {
  it('adds, swaps, removes; shop/bank and unknown figures draw nothing', () => {
    const w = makeWorld();
    w.setNpcMarker('n', 'questAvailable');
    expect(marks(w)).toHaveLength(1);
    const first = marks(w)[0]!;
    const mat = first.material;
    w.setNpcMarker('n', 'questHandIn');
    expect(marks(w)).toHaveLength(1);
    expect(marks(w)[0]).toBe(first);
    expect(first.material).not.toBe(mat);
    w.setNpcMarker('n', 'shop');
    expect(marks(w)).toHaveLength(0);
    w.setNpcMarker('n', 'questAvailable');
    w.setNpcMarker('n', null);
    expect(marks(w)).toHaveLength(0);
    w.setNpcMarker('ghost', 'questAvailable');
    expect(marks(w)).toHaveLength(0);
  });
  it('is placed above the figure, bobs with motion on and stays still when off; removed with the figure', () => {
    const w = makeWorld();
    w.setNpcMarker('n', 'questAvailable');
    const s = marks(w)[0]!;
    const ys: number[] = [];
    for (let i = 0; i < 40; i++) {
      w.render?.(0.05);
      ys.push(s.position.y);
    }
    expect(s.visible).toBe(true);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.01);
    expect(Math.min(...ys)).toBeGreaterThan(1.5);
    w.setMotionLevel('off');
    const off: number[] = [];
    for (let i = 0; i < 20; i++) {
      w.render?.(0.05);
      off.push(s.position.y);
    }
    expect(Math.max(...off) - Math.min(...off)).toBeLessThan(1e-9);
    w.removeFigure('n');
    expect(marks(w)).toHaveLength(0);
  });
  it('dispose removes markers', () => {
    const w = makeWorld();
    w.setNpcMarker('n', 'questHandIn');
    w.dispose();
    expect(marks(w)).toHaveLength(0);
  });
});
