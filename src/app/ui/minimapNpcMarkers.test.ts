import { describe, expect, it } from 'vitest';
import { drawNpcMarkers, markerPx, readNpcMarkers } from '@app/ui/minimapNpcMarkers';
import type { MarkerCtx, NpcMarker } from '@app/ui/minimapNpcMarkers';
import type { MinimapView } from '@render/index';

const view: MinimapView = { centre: { x: 50, y: 50 }, radiusPx: 80, pxPerTile: 4 };

function mockCtx() {
  const arcs: { x: number; y: number; r: number }[] = [];
  const texts: { t: string; x: number; y: number }[] = [];
  const calls: string[] = [];
  const ctx = {
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    beginPath: () => undefined,
    clip: () => calls.push('clip'),
    fill: () => undefined,
    stroke: () => undefined,
    arc: (x: number, y: number, r: number) => arcs.push({ x, y, r }),
    fillText: (t: string, x: number, y: number) => texts.push({ t, x, y }),
  } as unknown as MarkerCtx;
  return { ctx, arcs, texts, calls };
}

describe('drawNpcMarkers', () => {
  it('draws nothing and does not touch the ctx when empty', () => {
    const m = mockCtx();
    expect(drawNpcMarkers(m.ctx, [], view)).toBe(0);
    expect(m.calls).toEqual([]);
  });

  it('draws each glyph at its minimap position, after clipping to the circle', () => {
    const m = mockCtx();
    const ms: NpcMarker[] = [
      { x: 55, y: 50, kind: 'questAvailable' },
      { x: 50, y: 45, kind: 'questHandIn' },
    ];
    expect(drawNpcMarkers(m.ctx, ms, view)).toBe(2);
    expect(m.calls.slice(0, 2)).toEqual(['save', 'clip']);
    expect(m.arcs[0]).toMatchObject({ x: 80, y: 80, r: 80 });
    const icon = m.arcs.filter((a) => a.r < 10);
    expect(icon.map((a) => [a.x, a.y])).toEqual([
      [100, 80],
      [80, 60],
    ]);
    expect(m.texts.map((t) => t.t)).toEqual(['!', '?']);
  });

  it('skips markers outside the radius', () => {
    const m = mockCtx();
    expect(drawNpcMarkers(m.ctx, [{ x: 150, y: 50, kind: 'shop' }], view)).toBe(0);
    expect(m.texts).toEqual([]);
  });

  it('rotates positions with the minimap', () => {
    const p = markerPx({ x: 55, y: 50 }, view, Math.PI / 2);
    expect(p.x).toBeCloseTo(80, 5);
    expect(Math.abs(p.y - 80)).toBeCloseTo(20, 5);
  });
});

describe('readNpcMarkers', () => {
  it('guards a missing slice', () => {
    expect(readNpcMarkers({})).toEqual([]);
    expect(readNpcMarkers({ minimapMarkers: [{ x: 1, y: 2, kind: 'bank' }] })).toHaveLength(1);
  });
});
