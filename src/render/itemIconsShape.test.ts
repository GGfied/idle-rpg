import { describe, expect, it } from 'vitest';

/** Shape guards for icons that were redrawn because they read wrongly at 32 px (2026-12-18). */
const SVGS = import.meta.glob('/src/assets/sprites/items/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

function pathFor(id: string, fill: string): string {
  const svg = SVGS[`/src/assets/sprites/items/${id}.svg`] ?? '';
  const m = new RegExp(`<path fill="${fill}" d="([^"]*)"`).exec(svg);
  return m?.[1] ?? '';
}
const runs = (d: string) => d.split('M').length - 1;

describe('redrawn item icons', () => {
  it('bandit_bandana has a few big white dots, not stripes (old icon: 20+ one-pixel runs)', () => {
    const d = pathFor('bandit_bandana', '#f4ecd8');
    // three dots of ~5 rows each = ~15 runs; the old diagonal stripes were >= 20 runs of 1-2 px
    expect(runs(d)).toBeGreaterThan(6);
    expect(runs(d)).toBeLessThanOrEqual(20);
    const widest = Math.max(...[...d.matchAll(/h(\d+)/g)].map((x) => Number(x[1])));
    expect(widest).toBeGreaterThanOrEqual(4);
  });
  it('bat_wing has light finger bones fanning over a purple membrane', () => {
    expect(pathFor('bat_wing', '#d6c4e6')).not.toBe('');
    expect(runs(pathFor('bat_wing', '#9a7ab4'))).toBeGreaterThan(8);
  });
});
