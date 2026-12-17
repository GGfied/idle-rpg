import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike, type World3d } from './world3d';
import { hash01 } from './nodes3d';

const W = 800;
const H = 600;
function makeWorld(): World3d {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    parentNode: null,
  } as unknown as HTMLElement;
  const renderer = (): RendererLike => ({
    domElement: el,
    setSize() {},
    render() {},
    dispose() {},
  });
  const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
  const w = createWorld3d(parent, { renderer, chunkSize: 4 });
  w.setGround({ width: 40, height: 40, kindAt: () => 'grass' });
  w.setFollow(10, 10);
  w.rig.update(10);
  return w;
}
const meshes = (w: World3d) => {
  const out: THREE.Mesh[] = [];
  w.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o.userData.pickId === undefined && o.parent?.userData.pickId)
      out.push(o as THREE.Mesh);
  });
  return out;
};
const screenOf = (w: World3d, x: number, y: number, h: number) => {
  const v = new THREE.Vector3(x + 0.5, h, y + 0.5).project(w.rig.camera);
  return { cx: ((v.x + 1) / 2) * W, cy: ((1 - v.y) / 2) * H };
};

describe('nodes3d', () => {
  it('adds and removes nodes', () => {
    const w = makeWorld();
    w.addNode('t1', 'tree', 10, 10, 'oak_tree');
    w.addNode('r1', 'rock', 12, 10, 'iron_rock');
    w.addNode('s1', 'fishingSpot', 14, 10, 'net_spot');
    expect(meshes(w).length).toBe(1 + 1 + 3);
    w.removeNode('r1');
    w.removeNode('nope');
    expect(meshes(w).length).toBe(4);
  });

  it('setNodeState swaps tree to stump, rock to rubble, hides a spot', () => {
    const w = makeWorld();
    w.addNode('t1', 'tree', 10, 10);
    w.addNode('s1', 'fishingSpot', 14, 10);
    const tree = meshes(w)[0]!;
    const full = tree.geometry;
    w.setNodeState('t1', 'depleted');
    expect(tree.geometry).not.toBe(full);
    expect(tree.geometry.getAttribute('position').count).toBeLessThan(
      full.getAttribute('position').count,
    );
    w.setNodeState('t1', 'idle');
    expect(tree.geometry).toBe(full);
    w.setNodeState('s1', 'depleted');
    expect(meshes(w)[1]!.parent!.visible).toBe(false);
  });

  it('pickObject returns the tree id for trunk and canopy, null on empty ground', () => {
    const w = makeWorld();
    w.addNode('t1', 'tree', 10, 10, 'tree');
    const canopy = screenOf(w, 10, 10, 1.5);
    const trunk = screenOf(w, 10, 10, 0.4);
    expect(w.pickObject(canopy.cx, canopy.cy)).toBe('t1');
    expect(w.pickObject(trunk.cx, trunk.cy)).toBe('t1');
    expect(w.pickObject(30, H - 30)).toBeNull();
    w.setNodeState('t1', 'depleted');
    expect(w.pickObject(canopy.cx, canopy.cy)).toBeNull();
  });

  it('pickObject returns figure ids', () => {
    const w = makeWorld();
    w.addFigure('p');
    w.moveFigure('p', 10, 10, 0);
    const p = screenOf(w, 10, 10, 1.0);
    expect(w.pickObject(p.cx, p.cy)).toBe('p');
  });

  it('same-look trees share geometry and material; 50 trees = 50 draw calls', () => {
    const w = makeWorld();
    for (let i = 0; i < 50; i++) w.addNode(`t${i}`, 'tree', i % 20, Math.floor(i / 20), 'oak_tree');
    const ms = meshes(w);
    expect(ms).toHaveLength(50);
    expect(new Set(ms.map((m) => m.geometry)).size).toBe(1);
    expect(new Set(ms.map((m) => m.material)).size).toBe(1);
    w.addNode('p', 'tree', 3, 3, 'pine_tree');
    expect(meshes(w).at(-1)!.geometry).not.toBe(ms[0]!.geometry);
  });

  it('variation is deterministic per id and differs between ids', () => {
    const a = makeWorld();
    const b = makeWorld();
    a.addNode('same', 'tree', 1, 1);
    b.addNode('same', 'tree', 5, 5);
    const ga = meshes(a)[0]!.parent!;
    const gb = meshes(b)[0]!.parent!;
    expect(ga.rotation.y).toBe(gb.rotation.y);
    expect(ga.scale.x).toBe(gb.scale.x);
    expect(hash01('x', 1)).toBe(hash01('x', 1));
    expect(hash01('x', 1)).not.toBe(hash01('y', 1));
  });

  it('fishing spot rings animate in render', () => {
    const w = makeWorld();
    w.addNode('s', 'fishingSpot', 14, 10);
    const ring = meshes(w)[0]!;
    const s0 = ring.scale.x;
    w.render(0.3);
    expect(ring.scale.x).not.toBe(s0);
  });
});
