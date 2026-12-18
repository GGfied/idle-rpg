import type { VfxMode } from './types';

/** Pure parts of the 2D prayer overlay (icons above the nameplate, feet glow, activation burst). */

/** Ids in `next` that were not in `prev` (order kept; duplicates dropped). */
export function newlyAdded(prev: readonly string[], next: readonly string[]): string[] {
  const had = new Set(prev);
  const out: string[] = [];
  for (const id of next) {
    if (!had.has(id)) {
      had.add(id);
      out.push(id);
    }
  }
  return out;
}

/** Average of 0xRRGGBB colours (the glow's blended prayer colour). Empty list -> white. */
export function blendColors(colors: readonly number[]): number {
  if (colors.length === 0) return 0xffffff;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const c of colors) {
    r += (c >> 16) & 255;
    g += (c >> 8) & 255;
    b += c & 255;
  }
  const n = colors.length;
  return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
}

/** Centred x offsets (world px) for `count` icons of `size` with `gap` between, side by side. */
export function iconOffsets(count: number, size: number, gap: number): number[] {
  const step = size + gap;
  const start = (-(count - 1) * step) / 2;
  return Array.from({ length: count }, (_, i) => start + i * step);
}

/** Glow pulse by motion mode: full swing 'on', half 'reduced', none ('off' = static, also the base alpha). */
export function glowPulse(mode: VfxMode, swing: number): number {
  return mode === 'on' ? swing : mode === 'reduced' ? swing / 2 : 0;
}
