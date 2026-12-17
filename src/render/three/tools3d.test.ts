import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildFigureRig } from './figure3d';
import { createWorld3d, type RendererLike } from './world3d';

describe('held tools', () => {
  it('are unscaled in world space and clearly visible when shown', () => {
    const rig = buildFigureRig('player');
    rig.group.updateMatrixWorld(true);
    const t = rig.tool!;
    const min = { axe: 0.5, pick: 0.5, rod: 1 };
    for (const k of ['axe', 'pick', 'rod'] as const) {
      const o = t[k];
      const s = o.getWorldScale(new THREE.Vector3());
      expect(s.x).toBeCloseTo(1, 3);
      expect(s.y).toBeCloseTo(1, 3);
      expect(s.z).toBeCloseTo(1, 3);
      const b = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
      expect(Math.max(b.x, b.y, b.z)).toBeGreaterThan(min[k]);
    }
  });
});

describe('pickObject skip', () => {
  const W = 800;
  const H = 600;
  it('ignores skipped ids and picks what is behind', () => {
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
    w.addNode('t1', 'tree', 10, 10, 'tree');
    w.addFigure('p');
    w.moveFigure('p', 10, 10, 0);
    const first = w.pickObject(W / 2, H / 2);
    expect(first).not.toBeNull();
    // Tree stands on the figure's tile: figure is in front of or inside the trunk.
    expect(w.pickObject(W / 2, H / 2, { skip: [first!] })).not.toBe(first);
    expect(w.pickObject(W / 2, H / 2, { skip: ['p', 't1'] })).toBeNull();
  });
});
