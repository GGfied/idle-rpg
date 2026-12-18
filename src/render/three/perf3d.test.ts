import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, pickPixelRatio, type RendererLike, type World3d } from './world3d';

const W = 800;
const H = 600;

function setup(opts: { touch?: boolean; devicePixelRatio?: number } = {}) {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    parentNode: null,
  } as unknown as HTMLElement;
  const calls = { ratio: [] as number[], loss: 0, disposed: 0 };
  const renderer = (): RendererLike => ({
    domElement: el,
    setSize() {},
    setPixelRatio: (r) => calls.ratio.push(r),
    render() {},
    dispose: () => calls.disposed++,
    forceContextLoss: () => calls.loss++,
  });
  const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
  const w = createWorld3d(parent, { renderer, chunkSize: 8, ...opts });
  w.setGround({ width: 400, height: 40, kindAt: () => 'grass' });
  w.setFollow(10, 10);
  w.rig.update(10);
  return { w, calls };
}
const screenOf = (w: World3d, x: number, y: number, h: number) => {
  const v = new THREE.Vector3(x + 0.5, h, y + 0.5).project(w.rig.camera);
  return { cx: ((v.x + 1) / 2) * W, cy: ((1 - v.y) / 2) * H };
};
const instMeshes = (w: World3d) => {
  const out: THREE.InstancedMesh[] = [];
  w.scene.traverse((o) => {
    if ((o as THREE.InstancedMesh).isInstancedMesh && o.name !== 'tufts')
      out.push(o as THREE.InstancedMesh);
  });
  return out;
};

const figVisible = (w: World3d, id: string) => {
  let v: boolean | null = null;
  w.scene.traverse((o) => {
    if (o.name === id) v = o.visible;
  });
  return v;
};

describe('pixel ratio', () => {
  it('caps at 1.5 on touch and 2 on desktop', () => {
    expect(pickPixelRatio(3, true)).toBe(1.5);
    expect(pickPixelRatio(3, false)).toBe(2);
    expect(pickPixelRatio(1, true)).toBe(1);
    expect(setup({ touch: true, devicePixelRatio: 3 }).calls.ratio).toEqual([1.5]);
    expect(setup({ touch: false, devicePixelRatio: 3 }).calls.ratio).toEqual([2]);
  });
});

describe('dispose', () => {
  it('forces context loss and empties the scene', () => {
    const { w, calls } = setup();
    w.addNode('t', 'tree', 10, 10);
    w.addNode('s', 'fishingSpot', 12, 10);
    w.addFigure('p');
    w.addFacility('f', 'furnace', 14, 10);
    const geos = new Set<THREE.BufferGeometry>();
    w.scene.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (g) geos.add(g);
    });
    const spy = vi.fn();
    for (const g of geos) g.addEventListener('dispose', spy);
    w.dispose();
    expect(calls.loss).toBe(1);
    expect(calls.disposed).toBe(1);
    expect(w.scene.children).toHaveLength(0);
    expect(spy.mock.calls.length).toBeGreaterThan(geos.size / 2);
  });
});

describe('static matrices', () => {
  it('ground, facilities and buildings stop auto-updating', () => {
    const { w } = setup();
    w.addFacility('f', 'furnace', 14, 10);
    w.addFigure('p');
    const stat: boolean[] = [];
    const moving: boolean[] = [];
    w.scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      let top: THREE.Object3D = o;
      while (top.parent && top.parent !== w.scene) top = top.parent;
      if (top.userData.pickId === 'f' || w.ground!.group === top) stat.push(o.matrixAutoUpdate);
      if (top.userData.pickId === 'p') moving.push(o.matrixAutoUpdate);
    });
    expect(stat.length).toBeGreaterThan(1);
    expect(stat.every((a) => !a)).toBe(true);
    expect(moving.some((a) => a)).toBe(true);
  });
});

describe('instancing', () => {
  it('picks the right id and a depleted swap moves one instance', () => {
    const { w } = setup();
    w.addNode('a', 'tree', 10, 10, 'tree');
    w.addNode('b', 'tree', 14, 10, 'tree');
    w.render(0);
    const a = screenOf(w, 10, 10, 1.5);
    const b = screenOf(w, 14, 10, 1.5);
    expect(w.pickObject(a.cx, a.cy)).toBe('a');
    expect(w.pickObject(b.cx, b.cy)).toBe('b');
    w.setNodeState('a', 'depleted');
    w.render(0);
    const live = instMeshes(w).filter((m) => m.count > 0);
    expect(live.map((m) => m.count).sort()).toEqual([1, 1]);
    expect(w.pickObject(a.cx, a.cy)).toBeNull();
    expect(w.pickObject(b.cx, b.cy)).toBe('b');
    expect(w.stats().instanced).toBe(2);
  });
});

describe('distance culling', () => {
  it('hides far nodes and figures, shows them again when the target approaches', () => {
    const { w } = setup();
    w.addNode('far', 'tree', 200, 10);
    w.addNode('near', 'tree', 12, 10);
    w.addFigure('npc');
    w.moveFigure('npc', 200, 12, 0);
    w.render(0);
    expect(w.stats().instanced).toBe(1);
    expect(figVisible(w, 'npc')).toBe(false);
    w.setFollow(196, 10);
    w.rig.update(10);
    w.render(0);
    expect(w.stats().instanced).toBe(1);
    const a = screenOf(w, 200, 10, 1.5);
    expect(w.pickObject(a.cx, a.cy)).toBe('far');
    w.setFollow(10, 10);
    w.render(0);
    expect(w.stats().instanced).toBe(1);
    expect(w.pickObject(a.cx, a.cy)).toBeNull();
    expect(figVisible(w, 'npc')).toBe(false);
    w.setFollow(198, 12);
    w.render(0);
    expect(figVisible(w, 'npc')).toBe(true);
  });
});
