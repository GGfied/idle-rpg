import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SEABED_Y, WATER_SURFACE_Y, shoreHeight, isShoreTile } from './shore3d';
import { buildGround } from './ground3d';
import { ambientFragmentLit, ambientFragmentPost, ambientVertex } from './ambient3d';

// Water for x >= 8 (a straight, tile-aligned coast) on a 16x16 map.
const src = { width: 16, height: 16, kindAt: (x: number) => (x < 8 ? 'grass' : 'water') };

/** First x (scanning toward the water) where the land dips below the water surface on world row z. */
function shoreX(z: number): number {
  for (let x = 5; x < 11; x += 0.01) if (shoreHeight(src, x, z) < WATER_SURFACE_Y) return x;
  return NaN;
}

describe('smooth shoreline', () => {
  it('is flat inland, seabed offshore, and continuous in between', () => {
    expect(shoreHeight(src, 2, 5)).toBe(0);
    expect(shoreHeight(src, 13, 5)).toBe(SEABED_Y);
    let worst = 0;
    for (let z = 2; z < 14; z += 0.5)
      for (let x = 6; x < 10; x += 0.05)
        worst = Math.max(worst, Math.abs(shoreHeight(src, x + 0.05, z) - shoreHeight(src, x, z)));
    expect(worst).toBeLessThan(0.15); // a per-tile step would be 0.33+
  });

  it('puts the waterline at non-tile-aligned, wandering positions (no stair-step)', () => {
    const xs = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((z) => shoreX(z + 0.5));
    for (const x of xs) expect(Number.isFinite(x)).toBe(true);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.05);
    expect(xs.some((x) => Math.abs(x - Math.round(x)) > 0.05)).toBe(true);
  });

  it('builds sloped, subdivided land and water meshes only around the shore', () => {
    const g = buildGround(src, { chunkSize: 16 });
    const land = g.land[0]!.geometry;
    const pos = land.getAttribute('position');
    const nor = land.getAttribute('normal');
    // Vertices between tile centres sit strictly between the flat and seabed heights.
    let mid = 0;
    let tilted = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < -0.02 && pos.getY(i) > SEABED_Y + 0.02) mid++;
      if (nor.getY(i) < 0.99) tilted++;
    }
    expect(mid).toBeGreaterThan(20);
    expect(tilted).toBeGreaterThan(10);
    expect(isShoreTile(src, 7, 5)).toBe(true);
    expect(isShoreTile(src, 2, 5)).toBe(false);
    // Neighbouring vertices on a row never jump by a whole tile step.
    const rows = new Map<number, Array<[number, number]>>();
    for (let i = 0; i < pos.count; i++) {
      const z = Math.round(pos.getZ(i) * 4);
      (rows.get(z) ?? rows.set(z, []).get(z)!).push([pos.getX(i), pos.getY(i)]);
    }
    for (const r of rows.values()) {
      r.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < r.length; i++)
        if (r[i]![0] - r[i - 1]![0] < 0.3)
          expect(Math.abs(r[i]![1] - r[i - 1]![1])).toBeLessThan(0.4);
    }
  });

  it('feeds the foam from a per-vertex shore depth (water only), shader-only', () => {
    const g = buildGround(src, { chunkSize: 16 });
    const shore = g.water[0]!.geometry.getAttribute('aShore');
    expect(shore).toBeTruthy();
    let near = 0;
    for (let i = 0; i < shore.count; i++) if (shore.getX(i) > 0 && shore.getX(i) < 0.1) near++;
    expect(near).toBeGreaterThan(5);
    expect(g.land[0]!.geometry.getAttribute('aShore')).toBeUndefined();
    expect(ambientFragmentPost('water')).toContain('uTime');
    expect(ambientFragmentLit('water')).toContain('aFoam');
    expect(ambientFragmentPost('land')).toBe('');
    expect(ambientVertex('water', 1)).toContain('vShore = aShore');
    expect(new THREE.Color()).toBeDefined();
  });
});
