/**
 * Pixel primitives for the 2D monster art (pure, no Phaser): shaded limbs, grid rotation and flash.
 * Same Grid / ramps / outline as `figureArt`, so monsters share the figures' light (top-left) and cell size.
 */
import { Grid, NONE, ellipse, mix, tone } from './figureArt';
import type { Ramp } from './figureArt';

export { Grid, NONE, ellipse, mix, tone };

/** A thick shaded line (a limb or a tail): discs stamped along it, lit on the left. */
export function limb(
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thick: number,
  rp: Ramp,
  bias = 0,
): void {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  const r = Math.max(0.5, thick / 2);
  for (let i = 0; i <= n; i++) {
    const cx = x0 + ((x1 - x0) * i) / n;
    const cy = y0 + ((y1 - y0) * i) / n;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const u = (x + 0.5 - cx) / r;
        const v = (y + 0.5 - cy) / r;
        if (u * u + v * v > 1.05) continue;
        g.set(x, y, tone(rp, 0.35 - 0.7 * u - 0.2 * v + bias));
      }
    }
  }
}

export function px(g: Grid, x: number, y: number, c: number): void {
  g.set(Math.round(x), Math.round(y), c);
}

/** Rotate a painted grid by `angle` (rad, clockwise on screen) about (px, py), then rest it on row `floorY`. */
export function rotateOnto(
  src: Grid,
  angle: number,
  pivotX: number,
  pivotY: number,
  floorY: number,
): Grid {
  const out = new Grid(src.w, src.h);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const tmp = new Grid(src.w, src.h);
  let maxY = -1;
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      // inverse map the destination cell centre back into the source
      const dx = x + 0.5 - pivotX;
      const dy = y + 0.5 - pivotY;
      const sx = Math.floor(pivotX + dx * cos + dy * sin);
      const sy = Math.floor(pivotY - dx * sin + dy * cos);
      const c = src.get(sx, sy);
      if (c === NONE) continue;
      tmp.set(x, y, c);
      if (y > maxY) maxY = y;
    }
  }
  const shift = maxY < 0 ? 0 : floorY - maxY;
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const c = tmp.get(x, y);
      if (c !== NONE) out.set(x, y + shift, c);
    }
  return out;
}

/** Tint every cell towards `col` (hit flash, death fade). */
export function tint(g: Grid, col: number, t: number): void {
  for (let i = 0; i < g.c.length; i++) if (g.c[i] !== NONE) g.c[i] = mix(g.c[i]!, col, t);
}

/** Squash a grid vertically about row `floorY` (a curled-up corpse): factor 1 = unchanged. */
export function squashY(src: Grid, factor: number, floorY: number): Grid {
  const out = new Grid(src.w, src.h);
  for (let y = 0; y < src.h; y++) {
    const sy = Math.round(floorY - (floorY - y) / factor);
    for (let x = 0; x < src.w; x++) {
      const c = src.get(x, sy);
      if (c !== NONE) out.set(x, y, c);
    }
  }
  return out;
}
