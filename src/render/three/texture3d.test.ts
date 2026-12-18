import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ATLAS_CELLS,
  CELL_PX,
  atlasTexture,
  flushBakes,
  pendingBakes,
  prewarmTextures,
  resetTextureCache,
  setTextureQuality,
  sharedAtlasMaterial,
} from './texture3d';
import { buildGround } from './ground3d';
import { buildBuilding } from './buildings3d';
import { vertexMat } from './nodes3d';

afterEach(() => {
  vi.useRealTimers();
  setTextureQuality(false);
  resetTextureCache();
});

const kindAt = (x: number) => (x < 4 ? 'grass' : x < 6 ? 'path' : 'water');

describe('async atlas bake', () => {
  it('returns a placeholder at once, paints in idle time, keeps the same texture and material', () => {
    vi.useFakeTimers();
    prewarmTextures(true);
    const t = atlasTexture('ground');
    const m = sharedAtlasMaterial('ground', false);
    expect(m.map).toBe(t);
    expect(pendingBakes()).toBe(2);
    const d = t.image.data as Uint8Array;
    const v0 = t.version;
    const at = (ci: number) => {
      const S = CELL_PX.touch;
      return d[((Math.floor(ci / 4) * S + 30) * t.image.width + (ci % 4) * S + 30) * 4 + 1]!;
    };
    expect(new Set([at(0), at(1), at(2)]).size).toBe(1); // flat placeholder
    vi.runAllTimers(); // idle steps are macrotasks: run them all, no wall-clock wait
    expect(pendingBakes()).toBe(0);
    expect(t.version).toBeGreaterThan(v0);
    expect(new Set([at(0), at(1), at(2), at(3)]).size).toBeGreaterThan(1);
    expect(sharedAtlasMaterial('ground', false)).toBe(m);
    expect(m.map).toBe(t);
  });
});

describe('painted atlases', () => {
  it('returns the same cached texture per atlas and sizes by device class', () => {
    setTextureQuality(false);
    const a = atlasTexture('ground');
    expect(atlasTexture('ground')).toBe(a);
    expect(a.image.width).toBe(4 * CELL_PX.desktop);
    expect(a.image.height).toBe(2 * CELL_PX.desktop);
    expect(atlasTexture('object')).not.toBe(a);
    setTextureQuality(true);
    const t = atlasTexture('ground');
    expect(t).not.toBe(a);
    expect(t.image.width).toBe(4 * CELL_PX.touch);
  });

  it('is sRGB, mipmapped and every cell is painted (not flat, not black)', () => {
    const t = atlasTexture('ground');
    flushBakes();
    expect(t.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(t.generateMipmaps).toBe(true);
    const S = CELL_PX.desktop;
    const W = t.image.width;
    const d = t.image.data as Uint8Array;
    ATLAS_CELLS.ground.forEach((name, ci) => {
      let sum = 0;
      let sq = 0;
      const n = 64 * 64;
      for (let y = 0; y < 64; y++)
        for (let x = 0; x < 64; x++) {
          const i = ((Math.floor(ci / 4) * S + 20 + y) * W + (ci % 4) * S + 20 + x) * 4 + 1;
          sum += d[i]!;
          sq += d[i]! * d[i]!;
        }
      const mean = sum / n;
      expect(mean, name).toBeGreaterThan(90);
      expect(Math.sqrt(sq / n - mean * mean), name).toBeGreaterThan(3);
    });
  });

  it('cells tile seamlessly: gutter copies the opposite edge', () => {
    const t = atlasTexture('object');
    flushBakes();
    const S = CELL_PX.desktop;
    const W = t.image.width;
    const d = t.image.data as Uint8Array;
    const px = (x: number, y: number) => d[(y * W + x) * 4]!;
    const G = 8;
    const P = S - 2 * G;
    for (const ci of [0, 5, 8]) {
      const ox = (ci % 4) * S;
      const oy = Math.floor(ci / 4) * S;
      // left gutter pixel == last content pixel of the row
      expect(px(ox + G - 1, oy + 50)).toBe(px(ox + G + P - 1, oy + 50));
      // top gutter row == last content row
      expect(px(ox + 50, oy + G - 1)).toBe(px(ox + 50, oy + G + P - 1));
    }
  });

  it('materials carry the atlas map and share per atlas', () => {
    const m = sharedAtlasMaterial('object', true);
    expect(m.map).toBe(atlasTexture('object'));
    expect(m.map!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(vertexMat()).toBe(m);
    const g = buildGround({ width: 8, height: 4, kindAt }, { chunkSize: 8 });
    for (const mesh of [...g.land, ...g.water]) {
      const gm = mesh.material as THREE.MeshLambertMaterial;
      expect(gm.map).toBe(atlasTexture('ground'));
      expect(mesh.geometry.getAttribute('aUv')).toBeTruthy();
    }
    const b = buildBuilding({
      id: 'h',
      rect: { x: 1, y: 1, w: 4, h: 4 },
      doors: [{ x: 2, y: 4 }],
      roof: 'slate',
    });
    expect((b.roof.material as THREE.MeshLambertMaterial).map).toBe(atlasTexture('object'));
    expect((b.walls.material as THREE.MeshLambertMaterial).map).toBe(atlasTexture('object'));
  });

  it('ground vertex colours are smooth: no per-tile jumps inside a kind', () => {
    const g = buildGround({ width: 4, height: 4, kindAt: () => 'grass' }, { chunkSize: 4 });
    const col = g.land[0]!.geometry.getAttribute('color');
    // adjacent quads share corner colours exactly -> compare quad 0 corner 1 with quad 1 corner 0
    const q = 4;
    expect(col.getX(1)).toBeCloseTo(col.getX(q), 5);
    expect(col.getY(1)).toBeCloseTo(col.getY(q), 5);
  });

  it('blends kind borders: path next to grass gets a secondary cell and weight', () => {
    const g = buildGround({ width: 8, height: 4, kindAt }, { chunkSize: 8 });
    const mix = g.land[0]!.geometry.getAttribute('aMix');
    let any = 0;
    for (let i = 0; i < mix.count; i++) any = Math.max(any, mix.getX(i));
    expect(any).toBeGreaterThan(0.2);
  });
});
