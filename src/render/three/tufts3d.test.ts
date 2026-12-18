import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TUFT_RADIUS, TUFTS_PER_TILE, createTufts } from './tufts3d';

// Grass x < 20, path x 20..21, grass 22..27, sand 28, water beyond; a 4x4 building at (8,8).
const src = {
  width: 48,
  height: 24,
  kindAt: (x: number) =>
    x < 20 ? 'grass' : x < 22 ? 'path' : x < 28 ? 'grass' : x < 29 ? 'sand' : 'water',
};

function tilesOf(t: ReturnType<typeof createTufts>): Array<[number, number]> {
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const out: Array<[number, number]> = [];
  for (let i = 0; i < t.count; i++) {
    t.mesh.getMatrixAt(i, m);
    p.setFromMatrixPosition(m);
    out.push([Math.floor(p.x), Math.floor(p.z)]);
  }
  return out;
}

describe('grass tufts', () => {
  it('is ONE instanced draw call with a bounded instance count', () => {
    const t = createTufts(false);
    t.setSource(src);
    t.update(10, 12);
    expect(t.count).toBeGreaterThan(50);
    expect(t.count).toBeLessThanOrEqual((TUFT_RADIUS * 2 + 1) ** 2 * TUFTS_PER_TILE.desktop);
    expect(t.mesh.isInstancedMesh).toBe(true);
    expect(t.mesh.castShadow).toBe(false);
  });

  it('plants none on paths, sand, water, next to them, or within the radius edge', () => {
    const t = createTufts(false);
    t.setSource(src);
    t.update(22, 12);
    const tiles = tilesOf(t);
    expect(tiles.length).toBeGreaterThan(20);
    for (const [x] of tiles) {
      expect(src.kindAt(x)).toBe('grass');
      expect(x <= 18 || (x >= 23 && x <= 26)).toBe(true); // 19..22 touch the path, 27+ the sand
    }
    for (const [x, y] of tiles) expect(Math.hypot(x - 22, y - 12)).toBeLessThan(TUFT_RADIUS + 1);
  });

  it('keeps buildings bare and thins out on touch', () => {
    const d = createTufts(false);
    const m = createTufts(true);
    for (const t of [d, m]) {
      t.setSource({ width: 48, height: 24, kindAt: () => 'grass' });
      t.update(10, 12);
    }
    expect(m.count).toBeLessThan(d.count);
    expect(m.count).toBeGreaterThan(0);
    d.setBlockers([{ x: 8, y: 10, w: 4, h: 4 }]);
    d.update(10, 12);
    for (const [x, y] of tilesOf(d)) expect(x >= 7 && x <= 12 && y >= 9 && y <= 14).toBe(false);
  });

  it('only rebuilds once the target moved far enough, and swaps nothing for no source', () => {
    const t = createTufts(false);
    t.update(5, 5);
    expect(t.count).toBe(0);
    t.setSource(src);
    t.update(10, 12);
    const first = t.count;
    t.mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(99, 0, 99));
    t.update(10.5, 12); // < 2 tiles: untouched
    expect(t.count).toBe(first);
    const m = new THREE.Matrix4();
    t.mesh.getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).x).toBe(99);
    t.update(14, 12); // moved 4 tiles: rebuilt
    t.mesh.getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).x).not.toBe(99);
  });
});
