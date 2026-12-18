/**
 * Tiny tileable painter for the procedural 3D textures. Pure (no canvas, no THREE): a square RGB float
 * buffer whose every operation wraps at the edges, so a finished cell tiles seamlessly. Colours are
 * sRGB 0..1 "relative to the vertex colour" (near-white tints; the vertex colour supplies the hue).
 */
export type Rgb = readonly [number, number, number];

/** Deterministic hash of integer lattice coords to 0..1. */
export function h2(seed: number, x: number, y: number): number {
  let h =
    Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const sm = (t: number) => t * t * (3 - 2 * t);
const wrap = (v: number, n: number) => ((v % n) + n) % n;

export class Tex {
  readonly d: Float32Array;
  constructor(readonly n: number) {
    this.d = new Float32Array(n * n * 3);
  }
  fill(c: Rgb): this {
    for (let i = 0; i < this.n * this.n; i++) this.d.set(c, i * 3);
    return this;
  }
  /** Blend colour c at pixel (wrapped) with alpha a. */
  put(x: number, y: number, c: Rgb, a: number): void {
    const i = (wrap(Math.round(y), this.n) * this.n + wrap(Math.round(x), this.n)) * 3;
    const d = this.d;
    d[i] = d[i]! + (c[0] - d[i]!) * a;
    d[i + 1] = d[i + 1]! + (c[1] - d[i + 1]!) * a;
    d[i + 2] = d[i + 2]! + (c[2] - d[i + 2]!) * a;
  }
  /** Multiply all pixels by f(x, y) (a tileable function). */
  shade(f: (x: number, y: number) => number): this {
    const n = this.n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = f(x / n, y / n);
        const i = (y * n + x) * 3;
        this.d[i] = this.d[i]! * k;
        this.d[i + 1] = this.d[i + 1]! * k;
        this.d[i + 2] = this.d[i + 2]! * k;
      }
    return this;
  }
  /** Soft round dab, radius r pixels. */
  disc(cx: number, cy: number, r: number, c: Rgb, a: number): void {
    const R = Math.ceil(r);
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const dd = Math.hypot(x, y) / r;
        if (dd < 1) this.put(cx + x, cy + y, c, a * (1 - dd * dd));
      }
  }
  /** Soft-edged ellipse, rx/ry pixels, rotated by rot. */
  blob(cx: number, cy: number, rx: number, ry: number, rot: number, c: Rgb, a: number): void {
    const R = Math.ceil(Math.max(rx, ry));
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const u = (x * cs + y * sn) / rx;
        const v = (-x * sn + y * cs) / ry;
        const dd = u * u + v * v;
        if (dd < 1) this.put(cx + x, cy + y, c, a * Math.min(1, (1 - dd) * 2.5));
      }
  }
  /** Thin line (width 1 px) with wrap. */
  line(x0: number, y0: number, x1: number, y1: number, c: Rgb, a: number, w = 1): void {
    const len = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= len; i++) {
      const t = i / len;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      this.put(x, y, c, a);
      if (w > 1) this.put(x + 1, y, c, a * 0.6);
    }
  }
}

/** Tileable value noise 0..1: `cells` lattice cells across the whole texture. */
export function vnoise(seed: number, u: number, v: number, cells: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = sm(x - x0);
  const fy = sm(y - y0);
  const g = (a: number, b: number) => h2(seed, wrap(a, cells), wrap(b, cells));
  const top = g(x0, y0) + (g(x0 + 1, y0) - g(x0, y0)) * fx;
  const bot = g(x0, y0 + 1) + (g(x0 + 1, y0 + 1) - g(x0, y0 + 1)) * fx;
  return top + (bot - top) * fy;
}

/** Tileable fractal noise 0..1. */
export function fbm(seed: number, u: number, v: number, cells: number, oct = 3): number {
  let sum = 0;
  let amp = 1;
  let tot = 0;
  for (let o = 0; o < oct; o++) {
    sum += vnoise(seed + o * 31, u, v, cells << o) * amp;
    tot += amp;
    amp *= 0.5;
  }
  return sum / tot;
}

/** Tileable Voronoi: nearest/second-nearest distance (0..~1 of cell size) and the owning cell's hash. */
export function voronoi(
  seed: number,
  u: number,
  v: number,
  cells: number,
): { f1: number; f2: number; id: number; cx: number; cy: number } {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let f1 = 9;
  let f2 = 9;
  let id = 0;
  let cx = 0;
  let cy = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const gx = wrap(ix + i, cells);
      const gy = wrap(iy + j, cells);
      const px = ix + i + 0.15 + 0.7 * h2(seed, gx, gy);
      const py = iy + j + 0.15 + 0.7 * h2(seed + 7, gx, gy);
      const d = Math.hypot(px - x, py - y);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = h2(seed + 13, gx, gy);
        cx = px;
        cy = py;
      } else if (d < f2) f2 = d;
    }
  return { f1, f2, id, cx, cy };
}

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const scale = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
