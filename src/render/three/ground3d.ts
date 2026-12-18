import * as THREE from 'three';
import type { TileSource } from '@render/tilemap';
import { tileColor, type TilePalette } from '@render/palette';
import { PALETTE_3D, WATER_OPACITY_3D } from './palette3d';
import { cellIndex, patchAtlas } from './texture3d';
import { vnoise } from './paint3d';

export const WATER_SURFACE_Y = -0.12;
export const SEABED_Y = -0.45;
const WATER_COLOR = 0x346c72;
/** Ground texture repeats once per this many tiles. */
const TEX_TILES = 2;
/** Low-frequency colour wander, in tiles per noise cell (smooth: no per-tile jumps). */
const WANDER_TILES = 7;

export interface GroundOptions {
  chunkSize: number;
  palette?: TilePalette;
}

export interface Ground3d {
  group: THREE.Group;
  /** Land meshes, one per chunk. */
  land: THREE.Mesh[];
  /** Water meshes, one per chunk that has water. */
  water: THREE.Mesh[];
  dispose(): void;
}

const TMP = new THREE.Color();
const NEIGHBOURS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

const ch = (c: number, s: number) => (c >> s) & 255;

class QuadBuilder {
  pos: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  cell: number[] = [];
  cell2: number[] = [];
  mix: number[] = [];
  idx: number[] = [];
  /** colors/mixes: 4 corner values (x,z), (x+1,z), (x+1,z+1), (x,z+1). */
  quad(
    x: number,
    y: number,
    z: number,
    colors: readonly number[],
    cell: number,
    cell2: number,
    mixes: readonly number[],
  ): void {
    const b = this.pos.length / 3;
    this.pos.push(x, y, z, x + 1, y, z, x + 1, y, z + 1, x, y, z + 1);
    const k = 1 / TEX_TILES;
    this.uv.push(x * k, z * k, (x + 1) * k, z * k, (x + 1) * k, (z + 1) * k, x * k, (z + 1) * k);
    for (let i = 0; i < 4; i++) {
      // Hex values are sRGB; the renderer outputs sRGB, so vertex colours must be linear.
      TMP.setHex(colors[i]!);
      this.col.push(TMP.r, TMP.g, TMP.b);
      this.cell.push(cell);
      this.cell2.push(cell2);
      this.mix.push(mixes[i]!);
    }
    this.idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  mesh(material: THREE.Material): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('aUv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('aCell', new THREE.Float32BufferAttribute(this.cell, 1));
    geo.setAttribute('aCell2', new THREE.Float32BufferAttribute(this.cell2, 1));
    geo.setAttribute('aMix', new THREE.Float32BufferAttribute(this.mix, 1));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, material);
  }
}

/** Build merged ground meshes: one land mesh per chunk plus one water mesh per chunk with water. */
export function buildGround(src: TileSource, opts: GroundOptions): Ground3d {
  const palette = opts.palette ?? PALETTE_3D;
  const cs = Math.max(1, Math.floor(opts.chunkSize));
  const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const waterMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: WATER_OPACITY_3D,
    depthWrite: false,
  });
  patchAtlas(landMat, 'ground', true, 'land');
  patchAtlas(waterMat, 'ground', true, 'water');
  const group = new THREE.Group();
  const land: THREE.Mesh[] = [];
  const water: THREE.Mesh[] = [];

  /** Terrain kind used by the land layer (water floors read as sand; off-map as the same kind). */
  const landKind = (x: number, y: number, fallback: string): string => {
    const k = src.kindAt(x, y);
    return k === undefined ? fallback : k === 'water' ? 'sand' : k;
  };
  const baseOf = (kind: string): number => palette[kind]?.base ?? tileColor(kind, 0, 0, palette);
  const wander = (kind: string, vx: number, vz: number): number => {
    const v = palette[kind]?.variation ?? 0;
    return Math.round(
      (vnoise(5, vx / (WANDER_TILES * 8), vz / (WANDER_TILES * 8), 8) * 2 - 1) * v * 1.1,
    );
  };
  /** Smooth colour at lattice vertex (vx, vz): average of the four tiles meeting there, plus wander. */
  const vertexColor = (vx: number, vz: number, kinds: readonly string[]): number => {
    let r = 0;
    let g = 0;
    let b = 0;
    let d = 0;
    for (const k of kinds) {
      const c = baseOf(k);
      r += ch(c, 16);
      g += ch(c, 8);
      b += ch(c, 0);
      d += wander(k, vx, vz);
    }
    const n = kinds.length;
    const cl = (v: number) => Math.min(255, Math.max(0, Math.round(v / n + d / n)));
    return (cl(r) << 16) | (cl(g) << 8) | cl(b);
  };

  for (let cy = 0; cy * cs < src.height; cy++) {
    for (let cx = 0; cx * cs < src.width; cx++) {
      const lb = new QuadBuilder();
      const wb = new QuadBuilder();
      const x1 = Math.min(src.width, (cx + 1) * cs);
      const y1 = Math.min(src.height, (cy + 1) * cs);
      for (let y = cy * cs; y < y1; y++) {
        for (let x = cx * cs; x < x1; x++) {
          const raw = src.kindAt(x, y);
          if (raw === undefined) continue;
          const kind = raw === 'water' ? 'sand' : raw;
          // Most common different neighbouring kind -> the secondary painted cell.
          const counts = new Map<string, number>();
          for (const [dx, dy] of NEIGHBOURS) {
            const nk = landKind(x + dx, y + dy, kind);
            if (nk !== kind) counts.set(nk, (counts.get(nk) ?? 0) + 1);
          }
          let k2 = kind;
          let best = 0;
          for (const [k, n] of counts)
            if (n > best) {
              best = n;
              k2 = k;
            }
          const corners = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ] as const;
          const colors: number[] = [];
          const mixes: number[] = [];
          for (const [i, j] of corners) {
            const around = [
              landKind(x + i - 1, y + j - 1, kind),
              landKind(x + i, y + j - 1, kind),
              landKind(x + i - 1, y + j, kind),
              landKind(x + i, y + j, kind),
            ];
            colors.push(vertexColor(x + i, y + j, around));
            mixes.push(k2 === kind ? 0 : around.filter((k) => k === k2).length / 4);
          }
          lb.quad(
            x,
            raw === 'water' ? SEABED_Y : 0,
            y,
            colors,
            cellIndex('ground', kind),
            cellIndex('ground', k2),
            mixes,
          );
          if (raw === 'water') {
            const wc = palette.water?.base ?? WATER_COLOR;
            const cols = corners.map(([i, j]) => {
              const base = vertexColor(x + i, y + j, ['water']);
              return palette.water ? base : wc;
            });
            const wcell = cellIndex('ground', 'water');
            wb.quad(x, WATER_SURFACE_Y, y, cols, wcell, wcell, [0, 0, 0, 0]);
          }
        }
      }
      if (lb.idx.length) {
        const m = lb.mesh(landMat);
        m.name = `land_${cx}_${cy}`;
        land.push(m);
        group.add(m);
      }
      if (wb.idx.length) {
        const m = wb.mesh(waterMat);
        m.name = `water_${cx}_${cy}`;
        m.renderOrder = 1;
        water.push(m);
        group.add(m);
      }
    }
  }
  return {
    group,
    land,
    water,
    dispose() {
      for (const m of [...land, ...water]) m.geometry.dispose();
      landMat.dispose();
      waterMat.dispose();
    },
  };
}
