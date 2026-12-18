/* eslint-disable @typescript-eslint/no-explicit-any -- hand-rolled Phaser fakes */
import { describe, expect, it, vi } from 'vitest';
import { createPrayerFx } from './prayerFx';
import { blendColors, glowPulse, iconOffsets, newlyAdded } from './prayerLogic';
import { prayerIconSource } from '@render/index';
import { LIMITS_DESKTOP, LIMITS_MOBILE } from './data';
import type { VfxMode } from './types';

/** Chainable stand-in for any Phaser game object. */
function fakeObj(extra: object = {}): any {
  const o: any = { visible: true, destroyed: false, ...extra };
  return new Proxy(o, {
    get: (t, k: string) =>
      k in t
        ? t[k]
        : (...a: unknown[]) => {
            if (k === 'setVisible') t.visible = a[0];
            if (k === 'setTexture') t.texture = a[0];
            if (k === 'setDisplaySize') t.size = a[0];
            if (k === 'destroy') t.destroyed = true;
            return t.self;
          },
  });
}
function make(mode: VfxMode = 'on') {
  const have = new Set<string>();
  const pending: (() => void)[] = [];
  const waiting = new Map<string, () => void>();
  const loads: string[] = [];
  const tweens: any[] = [];
  const objs: any[] = [];
  const mk = (extra?: object) => {
    const raw: any = { visible: true };
    const p = fakeObj({ ...extra, self: undefined });
    raw.p = p;
    objs.push(p);
    (p as any).self = p;
    return p;
  };
  const scene: any = {
    cameras: { main: { zoom: 1 } },
    events: { on: vi.fn(), off: vi.fn() },
    textures: {
      exists: (k: string) => have.has(k),
      addBase64: (k: string) => {
        loads.push(k);
        pending.push(() => {
          have.add(k);
          waiting.get(k)?.(); // the real decode is async; this fires the addtexture hook
        });
      },
      once: (e: string, cb: () => void) => waiting.set(e.replace('addtexture-', ''), cb),
    },
    add: { image: () => mk({ kind: 'image' }), ellipse: () => mk({ kind: 'ellipse' }) },
    tweens: {
      add: (c: any) => {
        const t = { remove: vi.fn(), cfg: c };
        tweens.push(t);
        return t;
      },
    },
  };
  const bursts: [number, number, number][] = [];
  const state = { mode };
  const fx = createPrayerFx(scene, {
    iconPx: 22,
    mode: () => state.mode,
    burst: (x, y, c) => bursts.push([x, y, c]),
  });
  const container: any = { x: 5, y: 7, add: vi.fn(), addAt: vi.fn(), once: vi.fn() };
  const flush = () => pending.splice(0).forEach((f) => f());
  return { flush, fx, scene, loads, tweens, objs, bursts, container, state };
}
const icons = (objs: any[]) => objs.filter((o) => o.kind === 'image' && o.visible);

describe('prayer pure logic', () => {
  it('newlyAdded only returns ids not previously shown', () => {
    expect(newlyAdded(['a'], ['a', 'b', 'b'])).toEqual(['b']);
    expect(newlyAdded([], [])).toEqual([]);
  });
  it('blends colours and lays icons out centred', () => {
    expect(blendColors([0xff0000, 0x0000ff])).toBe(0x800080);
    expect(iconOffsets(2, 20, 4)).toEqual([-12, 12]);
    expect(iconOffsets(1, 20, 4)[0]).toBeCloseTo(0);
  });
  it('pulse: full on, half reduced, none off', () => {
    expect([glowPulse('on', 0.2), glowPulse('reduced', 0.2), glowPulse('off', 0.2)]).toEqual([
      0.2, 0.1, 0,
    ]);
  });
  it('phone icons are 20px, desktop 22px', () => {
    expect([LIMITS_DESKTOP.prayerIconPx, LIMITS_MOBILE.prayerIconPx]).toEqual([22, 20]);
  });
});

describe('createPrayerFx', () => {
  it('shows one icon per active prayer and clears them', () => {
    const m = make();
    m.fx.set({ container: m.container }, ['stone_ward', 'keen_edge']);
    expect(icons(m.objs)).toHaveLength(0); // textures still decoding
    m.flush();
    expect(icons(m.objs)).toHaveLength(2);
    m.fx.set({ container: m.container }, []);
    expect(icons(m.objs)).toHaveLength(0);
  });
  it('glow exists only while a prayer is active', () => {
    const m = make();
    const t = { container: m.container };
    m.fx.set(t, ['quick_mend']);
    const glow = m.objs.find((o) => o.kind === 'ellipse')!;
    expect(glow.visible).toBe(true);
    m.fx.set(t, []);
    expect(glow.visible).toBe(false);
  });
  it('bursts only for newly added ids, in the prayer colour', () => {
    const m = make();
    const t = { container: m.container };
    m.fx.set(t, ['stone_ward']);
    m.fx.set(t, ['stone_ward', 'keepsake']);
    m.fx.set(t, ['keepsake']);
    expect(m.bursts.map((b) => b[2])).toEqual([
      prayerIconSource('stone_ward')!.color,
      prayerIconSource('keepsake')!.color,
    ]);
  });
  it('loads each icon texture once, even across targets and updates', () => {
    const m = make();
    const other: any = { x: 0, y: 0, add: vi.fn(), addAt: vi.fn(), once: vi.fn() };
    m.fx.set({ container: m.container }, ['stone_ward']);
    m.fx.set({ container: other }, ['stone_ward']);
    m.flush();
    m.fx.set({ container: m.container }, ['stone_ward', 'iron_ward']);
    m.flush();
    expect(m.loads.sort()).toEqual(['prayer_iron_ward', 'prayer_stone_ward']);
  });
  it('pulse tween by mode: on full, reduced half, off none', () => {
    const swing = (mode: VfxMode) => {
      const m = make(mode);
      m.fx.set({ container: m.container }, ['keepsake']);
      return m.tweens.at(-1)?.cfg.alpha as number | undefined;
    };
    const on = swing('on')!;
    const reduced = swing('reduced')!;
    expect(on).toBeGreaterThan(reduced);
    expect(swing('off')).toBeUndefined();
  });
  it('off mode shows nothing and no burst', () => {
    const m = make('off');
    m.fx.set({ container: m.container }, ['keepsake']);
    expect(icons(m.objs)).toHaveLength(0);
    expect(m.bursts).toHaveLength(0);
  });
});
