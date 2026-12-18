import { Tex, fbm, h2, mix, vnoise, voronoi, type Rgb } from './paint3d';
import { paintPlanks } from './paintGround3d';

function speckle(t: Tex, seed: number, count: number, dark: Rgb, light: Rgb, a: number): void {
  for (let i = 0; i < count; i++)
    t.put(h2(seed, i, 1) * t.n, h2(seed, i, 2) * t.n, h2(seed, i, 3) > 0.5 ? dark : light, a);
}

function paintBark(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.84, 0.79, 0.73]);
  t.shade((u, v) => 0.78 + 0.34 * fbm(seed, u, v, 4, 3));
  // long vertical ridges and fissures
  for (let i = 0; i < 46; i++) {
    const x = h2(seed, i, 1) * n;
    const y = h2(seed, i, 2) * n;
    const len = n * (0.25 + 0.5 * h2(seed, i, 3));
    const dark = i % 3 !== 0;
    let px = x;
    for (let s = 0; s < len; s += 2) {
      px += (h2(seed, i, 10 + s) - 0.5) * 1.2;
      t.put(px, y + s, dark ? [0.38, 0.32, 0.27] : [1, 0.95, 0.88], dark ? 0.7 : 0.5);
      if (dark) t.put(px + 1, y + s, [1, 0.93, 0.85], 0.25);
    }
  }
  speckle(t, seed + 3, n * 2, [0.5, 0.45, 0.4], [1, 0.97, 0.9], 0.4);
  return t;
}

function paintLeaf(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.82, 0.93, 0.76]);
  t.shade((u, v) => 0.8 + 0.4 * fbm(seed, u, v, 3, 3));
  for (let i = 0; i < n * 1.4; i++) {
    const x = h2(seed, i, 1) * n;
    const y = h2(seed, i, 2) * n;
    const r = n * (0.012 + 0.018 * h2(seed, i, 3));
    const rot = h2(seed, i, 4) * 3.14;
    const k = h2(seed, i, 5);
    const c: Rgb = k < 0.4 ? [0.5, 0.7, 0.45] : k < 0.8 ? [0.9, 1, 0.62] : [1, 1, 0.82];
    t.blob(x, y, r * 1.5, r * 0.8, rot, c, 0.75);
  }
  speckle(t, seed + 2, n * 2, [0.38, 0.55, 0.36], [1, 1, 0.85], 0.55);
  return t;
}

function paintRock(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.9, 0.9, 0.88]);
  t.shade((u, v) => 0.7 + 0.5 * fbm(seed, u, v, 3, 4));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = voronoi(seed + 4, x / n, y / n, 4);
      const e = v.f2 - v.f1;
      if (v.id > 0.35 && e < 0.045) t.put(x, y, [0.2, 0.2, 0.2], 0.85 * (1 - e / 0.045));
      else if (v.id > 0.35 && e < 0.09) t.put(x, y, [1, 1, 1], 0.12);
      const l = fbm(seed + 9, x / n, y / n, 5, 3);
      if (l > 0.6)
        t.put(
          x,
          y,
          mix([0.8, 0.92, 0.66], [1, 0.96, 0.6], h2(seed, x >> 2, y >> 2)),
          Math.min(0.85, (l - 0.6) * 5) * 0.8,
        );
    }
  speckle(t, seed + 6, n * 3, [0.35, 0.35, 0.35], [1, 1, 1], 0.4);
  return t;
}

function paintMottle(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.92, 0.9, 0.88]);
  t.shade((u, v) => 0.78 + 0.4 * fbm(seed, u, v, 4, 3));
  speckle(t, seed + 1, n * 3, [0.55, 0.52, 0.5], [1, 1, 1], 0.35);
  return t;
}

function paintPlaster(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.97, 0.95, 0.9]);
  t.shade((u, v) => 0.84 + 0.3 * fbm(seed, u, v, 3, 4));
  for (let i = 0; i < 5; i++) {
    let x = h2(seed, i, 1) * n;
    let y = h2(seed, i, 2) * n;
    for (let s = 0; s < n * 0.15; s++) {
      x += (h2(seed, i, 20 + s) - 0.5) * 2;
      y += 0.8 + h2(seed, i, 40 + s) * 0.4;
      t.put(x, y, [0.5, 0.46, 0.4], 0.5);
    }
  }
  speckle(t, seed + 3, n * 3, [0.6, 0.57, 0.52], [1, 1, 1], 0.3);
  // timber frame: sill beam along the seam, post at the wrap edge
  const w = Math.round(n * 0.07);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const post = x < w || x >= n - w / 2;
      const beam = y < w || y >= n - w / 2;
      if (post || beam) {
        const g = 0.8 + 0.2 * vnoise(seed + 8, x / n, y / n, post ? 30 : 12);
        t.put(x, y, [0.55 * g, 0.4 * g, 0.28 * g], 0.95);
      }
    }
  return t;
}

function paintStoneCourses(n: number, seed: number): Tex {
  const t = new Tex(n);
  const rows = 4;
  const rh = n / rows;
  for (let y = 0; y < n; y++) {
    const r = Math.floor(y / rh);
    const ly = y / rh - r;
    const per = 2 + (r % 2);
    const bw = n / per;
    const off = ((r * 0.37 + h2(seed, r, 0) * 0.2) % 1) * bw;
    for (let x = 0; x < n; x++) {
      const bx = (x + off) % n;
      const b = Math.floor(bx / bw);
      const lx = bx / bw - b;
      const tone = 0.74 + 0.26 * h2(seed, r, b + 3);
      const grain = 0.88 + 0.2 * fbm(seed + r * 3 + b, x / n, y / n, 8, 2);
      let k = tone * grain;
      const edge = Math.min(ly, 1 - ly, (lx * bw) / rh, ((1 - lx) * bw) / rh);
      if (edge < 0.05) k *= 0.5;
      else if (edge < 0.12) k *= 0.9 + 0.2 * (ly > 0.5 ? 0 : 1);
      t.put(x, y, [k, k * 0.98, k * 0.94], 1);
    }
  }
  return t;
}

function paintDoor(n: number, seed: number): Tex {
  const t = paintPlanks(n, seed, 5, true, 0.9, false);
  const iron: Rgb = [0.22, 0.21, 0.21];
  for (const f of [0.2, 0.78])
    for (let y = -3; y <= 3; y++) t.line(0, f * n + y, n * 0.9, f * n + y, iron, 0.9);
  for (const f of [0.2, 0.78]) t.disc(n * 0.9, f * n, n * 0.02, iron, 0.9);
  t.disc(n * 0.8, n * 0.5, n * 0.035, [0.15, 0.14, 0.14], 0.95);
  t.disc(n * 0.8, n * 0.5, n * 0.02, [0.55, 0.5, 0.42], 0.9);
  t.shade((u, v) => (u < 0.03 || u > 0.97 || v > 0.97 ? 0.55 : 1));
  return t;
}

/** Overlapping roof shingles; `round` makes scalloped tiles with barrel ribs. */
function paintShingles(n: number, seed: number, rows: number, per: number, round: boolean): Tex {
  const t = new Tex(n);
  const rh = n / rows;
  const bw = n / per;
  for (let y = 0; y < n; y++) {
    const r = Math.floor(y / rh);
    const ly = y / rh - r;
    for (let x = 0; x < n; x++) {
      const bx = (x + (r % 2) * bw * 0.5) % n;
      const b = Math.floor(bx / bw);
      const lx = bx / bw - b;
      let k = (round ? 0.8 : 0.72) + 0.28 * h2(seed, r, b);
      k *= 0.9 + 0.2 * fbm(seed + b, x / n, y / n, 10, 2);
      if (round) k *= 0.9 + 0.1 * Math.cos(lx * Math.PI * 2);
      const curve = round ? (1 - Math.abs(lx - 0.5) * 2) ** 2 * 0.25 : 0;
      if (ly > 0.82 - curve)
        k *= 0.55; // shadow under the overlapping edge
      else if (ly < 0.1) k *= 1.1;
      if (lx < 0.03 || lx > 0.97) k *= 0.6;
      t.put(x, y, [k, k * 0.97, k * 0.95], 1);
    }
  }
  return t;
}

function paintThatch(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.95, 0.88, 0.66]);
  t.shade((u, v) => 0.75 + 0.4 * fbm(seed, u, v, 5, 3));
  for (let i = 0; i < n * 9; i++) {
    const x = h2(seed, i, 1) * n;
    const y = h2(seed, i, 2) * n;
    const l = n * (0.05 + 0.1 * h2(seed, i, 3));
    const k = h2(seed, i, 4);
    const c: Rgb = k < 0.45 ? [0.55, 0.45, 0.28] : k < 0.8 ? [1, 0.95, 0.7] : [0.8, 0.68, 0.4];
    t.line(x, y, x + (h2(seed, i, 5) - 0.5) * 3, y + l, c, 0.55);
  }
  t.shade((_u, v) => 1 - 0.28 * Math.max(0, Math.sin(v * Math.PI * 8)) ** 4);
  return t;
}

export const OBJECT_PAINTERS: Record<string, (n: number, seed: number) => Tex> = {
  bark: paintBark,
  leaf: paintLeaf,
  rock: paintRock,
  mottle: paintMottle,
  plaster: paintPlaster,
  stone: paintStoneCourses,
  wallplank: (n, s) => paintPlanks(n, s, 8, true, 0.95, true),
  door: paintDoor,
  slate: (n, s) => paintShingles(n, s, 8, 6, false),
  thatch: paintThatch,
  tile: (n, s) => paintShingles(n, s, 6, 5, true),
  wood: (n, s) => paintPlanks(n, s, 3, true, 0.92, false),
};
