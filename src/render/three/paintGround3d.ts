import { Tex, fbm, h2, mix, voronoi, vnoise, type Rgb } from './paint3d';

/** Strokes of grass-like marks: random short slanted lines. */
function strokes(
  t: Tex,
  seed: number,
  count: number,
  len: number,
  cols: readonly Rgb[],
  alpha: number,
  slant = 0.25,
): void {
  const n = t.n;
  for (let i = 0; i < count; i++) {
    const x = h2(seed, i, 1) * n;
    const y = h2(seed, i, 2) * n;
    const l = len * n * (0.6 + 0.8 * h2(seed, i, 3));
    const s = (h2(seed, i, 4) - 0.5) * 2 * slant;
    t.line(x, y, x + s * l, y - l, cols[Math.floor(h2(seed, i, 5) * cols.length)]!, alpha);
  }
}

function clover(t: Tex, cx: number, cy: number, r: number, seed: number): void {
  const dark: Rgb = [0.66, 0.86, 0.6];
  const light: Rgb = [0.82, 0.96, 0.7];
  for (let k = 0; k < 7; k++) {
    const x = cx + (h2(seed, k, 1) - 0.5) * r * 3;
    const y = cy + (h2(seed, k, 2) - 0.5) * r * 3;
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2 + h2(seed, k, 3) * 3;
      t.disc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.6, dark, 0.7);
    }
    t.disc(x, y, r * 0.35, light, 0.5);
  }
}

export function paintGrass(n: number, seed: number, flowers: boolean): Tex {
  const t = new Tex(n).fill([0.92, 0.95, 0.84]);
  t.shade((u, v) => 0.86 + 0.28 * fbm(seed, u, v, 3, 4));
  strokes(
    t,
    seed + 1,
    n * 5,
    0.06,
    [
      [0.62, 0.8, 0.48],
      [0.7, 0.86, 0.55],
    ],
    0.55,
  );
  strokes(
    t,
    seed + 2,
    n * 4,
    0.05,
    [
      [1, 1, 0.8],
      [0.95, 1, 0.72],
    ],
    0.5,
  );
  for (let i = 0; i < 4; i++)
    clover(
      t,
      h2(seed, i, 9) * n,
      h2(seed, i, 10) * n,
      n * (0.02 + 0.012 * h2(seed, i, 11)),
      seed + i,
    );
  if (flowers)
    for (let i = 0; i < 26; i++) {
      const x = h2(seed + 5, i, 1) * n;
      const y = h2(seed + 5, i, 2) * n;
      const c: Rgb = h2(seed + 5, i, 3) > 0.5 ? [1, 1, 0.92] : [1, 0.96, 0.62];
      t.disc(x, y, n * 0.012, c, 0.95);
      t.disc(x, y, n * 0.005, [0.9, 0.75, 0.3], 0.9);
    }
  return t;
}

export function paintDirt(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.95, 0.9, 0.82]);
  t.shade((u, v) => 0.82 + 0.34 * fbm(seed, u, v, 4, 4));
  // rutted tracks and grit
  t.shade((u, v) => 0.94 + 0.1 * vnoise(seed + 3, u, v, 16));
  for (let i = 0; i < n * 3; i++)
    t.put(
      h2(seed, i, 1) * n,
      h2(seed, i, 2) * n,
      h2(seed, i, 3) > 0.5 ? [0.62, 0.55, 0.46] : [1, 0.97, 0.9],
      0.5,
    );
  for (let i = 0; i < 16; i++) {
    const x = h2(seed + 9, i, 1) * n;
    const y = h2(seed + 9, i, 2) * n;
    const r = n * (0.012 + 0.022 * h2(seed + 9, i, 3));
    const rot = h2(seed + 9, i, 4) * 3;
    t.blob(x + 1, y + 2, r * 1.1, r * 0.8, rot, [0.5, 0.44, 0.36], 0.55);
    t.blob(x, y, r, r * 0.75, rot, mix([0.88, 0.84, 0.77], [1, 0.98, 0.93], h2(seed, i, 6)), 0.95);
    t.blob(x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.3, rot, [1, 1, 0.97], 0.5);
  }
  return t;
}

export function paintSand(n: number, seed: number): Tex {
  const t = new Tex(n).fill([1, 0.97, 0.88]);
  const waves = 5;
  t.shade((u, v) => {
    const warp = fbm(seed, u, v, 3, 3) * 2.4;
    return (
      0.93 +
      0.07 * Math.sin((v * waves + warp) * Math.PI * 2) +
      0.12 * (fbm(seed + 4, u, v, 6, 2) - 0.5)
    );
  });
  for (let i = 0; i < n * 4; i++)
    t.put(
      h2(seed, i, 1) * n,
      h2(seed, i, 2) * n,
      h2(seed, i, 3) > 0.5 ? [0.8, 0.73, 0.6] : [1, 1, 0.96],
      0.45,
    );
  for (let i = 0; i < 5; i++)
    t.blob(
      h2(seed + 2, i, 1) * n,
      h2(seed + 2, i, 2) * n,
      n * 0.014,
      n * 0.01,
      h2(seed, i, 7) * 3,
      [0.82, 0.78, 0.7],
      0.8,
    );
  return t;
}

export function paintWater(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.9, 0.97, 1]);
  t.shade((u, v) => 0.8 + 0.3 * fbm(seed, u, v, 3, 3));
  const n2 = n * n;
  for (let i = 0; i < n2; i++) {
    const x = i % n;
    const y = Math.floor(i / n);
    const v = voronoi(seed + 11, x / n, y / n, 5);
    const edge = v.f2 - v.f1;
    if (edge < 0.1) t.put(x, y, [1, 1, 1], (1 - edge / 0.1) * 0.8);
  }
  for (let i = 0; i < 14; i++) {
    const x = h2(seed, i, 1) * n;
    const y = h2(seed, i, 2) * n;
    t.blob(x, y, n * 0.07, n * 0.012, 0, [1, 1, 1], 0.35);
  }
  return t;
}

export function paintCobbles(n: number, seed: number): Tex {
  const t = new Tex(n).fill([0.85, 0.85, 0.85]);
  const cells = 5;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = voronoi(seed, x / n, y / n, cells);
      const e = v.f2 - v.f1; // 0 at the joint (cell units)
      const tone = 0.74 + 0.26 * v.id;
      const grain = 0.94 + 0.12 * vnoise(seed + 5, x / n, y / n, 24);
      let k = tone * grain;
      if (e < 0.14)
        k *= 0.45 + 0.55 * (e / 0.14); // mortar
      else if (e < 0.3) k *= 1 + 0.12 * (1 - (e - 0.14) / 0.16); // lit rim
      t.put(x, y, [k, k * 0.99, k * 0.96], 1);
    }
  return t;
}

/** Wooden planks: `count` boards, vertical or horizontal, with grain streaks, joints, knots and optional nails. */
export function paintPlanks(
  n: number,
  seed: number,
  count: number,
  vertical: boolean,
  tone: number,
  nails: boolean,
): Tex {
  const t = new Tex(n).fill([tone, tone * 0.93, tone * 0.82]);
  const w = n / count;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = vertical ? x : y; // across boards
      const idx = Math.floor(a / w);
      const rel = a / w - idx;
      const base = 0.8 + 0.2 * h2(seed, idx, 1);
      const grain =
        0.86 +
        0.16 * h2(seed + 3, Math.floor(a / 2), idx) +
        0.14 * vnoise(seed + idx, x / n, y / n, 6);
      let k = base * grain;
      if (rel < 0.06 || rel > 0.95) k *= 0.45;
      else if (rel < 0.14) k *= 1.08;
      t.put(x, y, [k, k * 0.95, k * 0.88], 1);
    }
  for (let i = 0; i < count; i++) {
    const along = h2(seed, i, 5) * n;
    const across = (i + 0.5) * w;
    const r = w * 0.18;
    const kx = vertical ? across : along;
    const ky = vertical ? along : across;
    t.blob(
      kx,
      ky,
      vertical ? r * 0.8 : r * 1.4,
      vertical ? r * 1.4 : r * 0.8,
      0,
      [0.5, 0.38, 0.28],
      0.7,
    );
    if (nails)
      for (const f of [0.1, 0.9]) {
        const nx = vertical ? across : f * n;
        const ny = vertical ? f * n : across;
        t.disc(nx, ny, n * 0.008, [0.3, 0.28, 0.27], 0.9);
      }
    // joint across the board
    const jx = vertical ? across - w * 0.5 : h2(seed, i, 8) * n;
    const jy = vertical ? h2(seed, i, 8) * n : across - w * 0.5;
    t.blob(
      jx + (vertical ? w * 0.5 : 0),
      jy + (vertical ? 0 : w * 0.5),
      vertical ? w * 0.46 : 1.2,
      vertical ? 1.2 : w * 0.46,
      0,
      [0.35, 0.28, 0.22],
      0.7,
    );
  }
  return t;
}

export const GROUND_PAINTERS: Record<string, (n: number, seed: number) => Tex> = {
  grass: (n, s) => paintGrass(n, s, false),
  flowers: (n, s) => paintGrass(n, s, true),
  path: paintDirt,
  sand: paintSand,
  water: paintWater,
  wall: paintCobbles,
  floor: (n, s) => paintPlanks(n, s, 5, false, 0.98, false),
  bridge: (n, s) => paintPlanks(n, s, 6, true, 0.9, true),
};
