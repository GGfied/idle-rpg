import { beforeEach, describe, expect, it } from 'vitest';
import { attachLabelClamp } from './labelClampHook';
import { layoutMinimapLabels, clearMinimapLabelCache } from './minimap';
import type { Minimap2D, MinimapLabel, MinimapView } from './minimap';
import { nameplateStyle, rectsOverlap, type Rect } from './nameplates';

describe('nameplate style', () => {
  it('phone plates are small, regular weight, thin outline', () => {
    const s = nameplateStyle(390);
    expect(parseFloat(s.fontSize)).toBeLessThanOrEqual(11.5);
    expect(s.fontStyle).toBe('normal');
    expect(s.strokeThickness).toBeLessThanOrEqual(2);
  });
  it('desktop keeps the 13px bold plate', () => {
    expect(nameplateStyle(1280).fontSize).toBe('13px');
  });
});

function fakeCamera() {
  const fns = new Set<() => void>();
  return {
    worldView: { left: 0, right: 2000 },
    on: (_e: 'prerender', fn: () => void) => fns.add(fn),
    off: (_e: 'prerender', fn: () => void) => fns.delete(fn),
    frame: () => fns.forEach((f) => f()),
  };
}
const mkLabel = () => ({ visible: true, x: 0, y: -60, width: 60, height: 14, alpha: 1 });
const rectOf = (b: { x: number; y: number }, l: ReturnType<typeof mkLabel>): Rect => ({
  l: b.x + l.x - l.width / 2,
  r: b.x + l.x + l.width / 2,
  b: b.y + l.y,
  t: b.y + l.y - l.height,
});

describe('nameplate collisions', () => {
  it('no two shown nameplates overlap, nor an NPC plate the player sprite', () => {
    const cam = fakeCamera();
    const mk = (x: number, y: number, role: 'player' | 'npc') => {
      const body = { x, y };
      const label = mkLabel();
      attachLabelClamp(cam, body, label, 4, undefined, role);
      return { body, label };
    };
    const player = mk(500, 500, 'player');
    const npcs = [
      mk(500, 480, 'npc'),
      mk(515, 475, 'npc'),
      mk(530, 500, 'npc'),
      mk(480, 470, 'npc'),
    ];
    cam.frame();
    cam.frame(); // the player plate reads the NPC rects of the previous frame
    const all = [player, ...npcs]
      .filter((e) => e.label.alpha === 1)
      .map((e) => rectOf(e.body, e.label));
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) expect(rectsOverlap(all[i]!, all[j]!)).toBe(false);
    const sprite: Rect = { l: 485, r: 515, t: 440, b: 500 };
    for (const n of npcs)
      if (n.label.alpha === 1) expect(rectsOverlap(rectOf(n.body, n.label), sprite)).toBe(false);
    expect(player.label.alpha).toBe(0); // "You" yields to the crowd
  });
});

describe('phone minimap region labels', () => {
  const ctx = {
    font: '',
    textAlign: '',
    textBaseline: '',
    measureText: (t: string) => ({ width: t.length * 5 }),
  } as unknown as Minimap2D;
  const region = (text: string, x: number, y: number): MinimapLabel => ({
    text,
    x,
    y,
    kind: 'region',
  });
  beforeEach(() => clearMinimapLabelCache());
  const names = [
    ['Aa', 995, 495],
    ['Bb', 1005, 495],
    ['Cc', 995, 505],
    ['Dd', 1005, 505],
    ['Ee', 1000, 490],
  ] as const;
  it('draws at most 2 on a phone circle, all on desktop', () => {
    const labels = names.map(([t, x, y]) => region(t, x, y));
    const phone: MinimapView = { centre: { x: 1000, y: 500 }, radiusPx: 60, pxPerTile: 4 };
    const desk: MinimapView = { ...phone, radiusPx: 130 };
    expect(layoutMinimapLabels(ctx, labels, phone).length).toBeLessThanOrEqual(2);
    expect(layoutMinimapLabels(ctx, labels, phone).length).toBe(2);
    expect(layoutMinimapLabels(ctx, labels, { ...desk, pxPerTile: 8 }).length).toBeGreaterThan(2);
  });
});
