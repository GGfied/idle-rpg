import * as THREE from 'three';
import type { TileSource } from '@render/tilemap';
import { tileColor, type TilePalette } from '@render/palette';
import { PALETTE_3D, WATER_OPACITY_3D } from './palette3d';
import { cellIndex, patchAtlas } from './texture3d';
import { vnoise } from './paint3d';
import { SEABED_Y, SHORE_SUB, WATER_SURFACE_Y, isShoreTile, shoreHeight } from './shore3d';

export { WATER_SURFACE_Y, SEABED_Y };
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
const smooth01 = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** One tile as an n x n grid of sub-quads; every vertex value is a function of its world position. */
interface GridSpec {
  x: number;
  z: number;
  n: number;
  cell: number;
  cell2: number;
  y(wx: number, wz: number): number;
  /** Colour (sRGB hex) at the sub-vertex with tile fractions (fx, fz). */
  color(wx: number, wz: number, fx: number, fz: number): number;
  mix(fx: number, fz: number): number;
  /** Optional linear brightness multiplier (wet sand). */
  shade?(wx: number, wz: number): number;
  /** Optional surface normal source: slope from finite differences of y. */
  sloped?: boolean;
  /** Water depth attribute (surface minus terrain); makes the builder emit aShore. */
  shore?(wx: number, wz: number): number;
}

class QuadBuilder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  cell: number[] = [];
  cell2: number[] = [];
  mix: number[] = [];
  shore: number[] = [];
  idx: number[] = [];
  hasShore = false;
  grid(g: GridSpec): void {
    const { n } = g;
    const b = this.pos.length / 3;
    const k = 1 / TEX_TILES;
    const e = 0.05;
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        const fx = i / n;
        const fz = j / n;
        const wx = g.x + fx;
        const wz = g.z + fz;
        const y = g.y(wx, wz);
        this.pos.push(wx, y, wz);
        if (g.sloped) {
          const dx = (g.y(wx + e, wz) - g.y(wx - e, wz)) / (2 * e);
          const dz = (g.y(wx, wz + e) - g.y(wx, wz - e)) / (2 * e);
          const l = Math.hypot(dx, 1, dz);
          this.nor.push(-dx / l, 1 / l, -dz / l);
        } else this.nor.push(0, 1, 0);
        this.uv.push(wx * k, wz * k);
        // Hex values are sRGB; the renderer outputs sRGB, so vertex colours must be linear.
        TMP.setHex(g.color(wx, wz, fx, fz));
        if (g.shade) TMP.multiplyScalar(g.shade(wx, wz));
        this.col.push(TMP.r, TMP.g, TMP.b);
        this.cell.push(g.cell);
        this.cell2.push(g.cell2);
        this.mix.push(g.mix(fx, fz));
        this.shore.push(g.shore ? g.shore(wx, wz) : 0);
      }
    }
    if (g.shore) this.hasShore = true;
    const w = n + 1;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = j * w + i;
        this.idx.push(b + a, b + a + w + 1, b + a + 1, b + a, b + a + w, b + a + w + 1);
      }
    }
  }
  mesh(material: THREE.Material): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('aUv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('aCell', new THREE.Float32BufferAttribute(this.cell, 1));
    geo.setAttribute('aCell2', new THREE.Float32BufferAttribute(this.cell2, 1));
    geo.setAttribute('aMix', new THREE.Float32BufferAttribute(this.mix, 1));
    if (this.hasShore) geo.setAttribute('aShore', new THREE.Float32BufferAttribute(this.shore, 1));
    geo.setIndex(this.idx);
    return new THREE.Mesh(geo, material);
  }
}

const lerpHex = (c: readonly number[], fx: number, fz: number): number => {
  let out = 0;
  for (const s of [16, 8, 0]) {
    const top = ch(c[0]!, s) * (1 - fx) + ch(c[1]!, s) * fx;
    const bot = ch(c[3]!, s) * (1 - fx) + ch(c[2]!, s) * fx;
    out = (out << 8) | Math.round(top * (1 - fz) + bot * fz);
  }
  return out;
};
const lerpMix = (m: readonly number[], fx: number, fz: number): number =>
  (m[0]! * (1 - fx) + m[1]! * fx) * (1 - fz) + (m[3]! * (1 - fx) + m[2]! * fx) * fz;
/** Depth of the terrain below the water surface at a point (> 0 under water). */
const depthAt = (src: TileSource, wx: number, wz: number): number =>
  WATER_SURFACE_Y - shoreHeight(src, wx, wz);
/** Deepest value the foam/shallow gradient cares about. */
const MAX_SHORE = SEABED_Y * -1 + WATER_SURFACE_Y;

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
          const cellA = cellIndex('ground', kind);
          const cellB = cellIndex('ground', k2);
          const shoreTile = isShoreTile(src, x, y);
          const n = shoreTile ? SHORE_SUB : 1;
          lb.grid({
            x,
            z: y,
            n,
            cell: cellA,
            cell2: cellB,
            y: shoreTile
              ? (wx, wz) => shoreHeight(src, wx, wz)
              : () => (raw === 'water' ? SEABED_Y : 0),
            color: (_wx, _wz, fx, fz) => lerpHex(colors, fx, fz),
            mix: (fx, fz) => lerpMix(mixes, fx, fz),
            // Wet sand darkens where the terrain meets the water.
            shade: shoreTile
              ? (wx, wz) => 1 - 0.22 * smooth01(0.0, 0.1, depthAt(src, wx, wz) + 0.12)
              : undefined,
            sloped: shoreTile,
          });
          if (raw === 'water' || shoreTile) {
            const wcell = cellIndex('ground', 'water');
            const wc = palette.water?.base ?? WATER_COLOR;
            wb.grid({
              x,
              z: y,
              n,
              cell: wcell,
              cell2: wcell,
              y: () => WATER_SURFACE_Y,
              color: (wx, wz) => (palette.water ? vertexColor(wx, wz, ['water']) : wc),
              mix: () => 0,
              shore: shoreTile ? (wx, wz) => depthAt(src, wx, wz) : () => MAX_SHORE,
            });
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
