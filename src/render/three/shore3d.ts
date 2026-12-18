import { vnoise } from './paint3d';

export const WATER_SURFACE_Y = -0.12;
export const SEABED_Y = -0.45;
/** Sub-quads per tile edge on shore tiles (smooth organic border, no per-tile step). */
export const SHORE_SUB = 4;
/** Shoreline wobble in water-field units (value noise, two octaves). */
const WOBBLE = 0.32;

export interface ShoreSource {
  width: number;
  height: number;
  kindAt(x: number, y: number): string | undefined;
}

const sstep = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Off-map reads as the nearest tile, so water continues past the edge. */
export function isWaterTile(src: ShoreSource, x: number, y: number): boolean {
  const cx = Math.min(src.width - 1, Math.max(0, x));
  const cy = Math.min(src.height - 1, Math.max(0, y));
  return src.kindAt(cx, cy) === 'water';
}

/** 0 on land .. 1 in water: bilinear blend of the tile-centre water flags (continuous across tile borders). */
export function waterField(src: ShoreSource, wx: number, wz: number): number {
  const u = wx - 0.5;
  const v = wz - 0.5;
  const x0 = Math.floor(u);
  const z0 = Math.floor(v);
  const fx = u - x0;
  const fz = v - z0;
  const f = (x: number, z: number) => (isWaterTile(src, x, z) ? 1 : 0);
  const top = f(x0, z0) * (1 - fx) + f(x0 + 1, z0) * fx;
  const bot = f(x0, z0 + 1) * (1 - fx) + f(x0 + 1, z0 + 1) * fx;
  return top * (1 - fz) + bot * fz;
}

/** Land height at a world point: flat inland, sloping into the seabed through a noise-wobbled shoreline. */
export function shoreHeight(src: ShoreSource, wx: number, wz: number): number {
  const w = waterField(src, wx, wz);
  if (w <= 0) return 0;
  if (w >= 1) return SEABED_Y;
  const n =
    vnoise(11, wx / 960, wz / 960, 320) - 0.5 + (vnoise(23, wx / 960, wz / 960, 740) - 0.5) * 0.5;
  return SEABED_Y * sstep(0.2, 0.8, w + n * 2 * WOBBLE * 4 * w * (1 - w));
}

/** True when the 3x3 around the tile holds both water and non-water (the tile needs a sloped, subdivided mesh). */
export function isShoreTile(src: ShoreSource, x: number, y: number): boolean {
  let water = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) if (isWaterTile(src, x + i, y + j)) water++;
  return water > 0 && water < 9;
}
