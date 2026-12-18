import { describe, expect, it } from 'vitest';
import { combineModifiers } from '@core/contracts';
import { makeCtx } from '@test-utils/index';
import {
  activeModifiers,
  createActivePrayers,
  rechargeAtAltar,
  tickActivePrayers,
  togglePrayer,
} from './active';
import { PRAYERS } from './data';
import { deserializePrayerPoints, serializePrayerPoints } from './logic';

const pts = (current: number) => ({ current });
const on = (ids: string[], level = 30) => {
  let s = createActivePrayers();
  for (const id of ids) {
    const r = togglePrayer(pts(30), s, id, { level });
    if (!r.ok) throw new Error(r.error.text);
    s = r.value;
  }
  return s;
};

describe('data', () => {
  it('has unique ids, levels <= 25 and valid rates', () => {
    expect(new Set(PRAYERS.map((p) => p.id)).size).toBe(PRAYERS.length);
    for (const p of PRAYERS) {
      expect(p.level).toBeLessThanOrEqual(25);
      expect(p.drainPerTick).toBeGreaterThan(0);
      expect(p.effect.id).toBe(`prayer:${p.id}`);
    }
  });
});

describe('togglePrayer', () => {
  it.each([
    ['stone_ward', 1, 5, true],
    ['razor_edge', 15, 5, false],
    ['razor_edge', 16, 5, true],
    ['keepsake', 24, 5, false],
    ['stone_ward', 1, 0, false],
  ])('%s at level %s with %s points -> ok %s', (id, level, current, okExpected) => {
    expect(togglePrayer(pts(current), createActivePrayers(), id, { level }).ok).toBe(okExpected);
  });

  it('locked text names requirement and current level', () => {
    const r = togglePrayer(pts(5), createActivePrayers(), 'razor_edge', { level: 3 });
    expect(r).toEqual({
      ok: false,
      error: { error: 'locked', text: 'Requires Prayer 16 (you: 3)' },
    });
  });

  it('no points and unknown ids fail with their code', () => {
    const np = togglePrayer(pts(0), createActivePrayers(), 'stone_ward', { level: 5 });
    expect(!np.ok && np.error.error).toBe('noPoints');
    const un = togglePrayer(pts(5), createActivePrayers(), 'nope', { level: 5 });
    expect(!un.ok && un.error.error).toBe('unknown');
  });

  it('same group replaces, different groups stack, toggling again turns off', () => {
    expect(on(['stone_ward', 'iron_ward']).active).toEqual(['iron_ward']);
    expect(on(['stone_ward', 'oak_arm', 'keen_edge']).active).toHaveLength(3);
    expect(on(['stone_ward', 'oak_arm', 'stone_ward']).active).toEqual(['oak_arm']);
  });

  it('turning off works with 0 points', () => {
    const r = togglePrayer(pts(0), on(['stone_ward']), 'stone_ward', { level: 5 });
    expect(r.ok && r.value.active).toEqual([]);
  });
});

describe('tickActivePrayers', () => {
  const run = (ids: string[], ticks: number, start: number) => {
    let points = pts(start);
    let prayers = on(ids);
    const events: string[] = [];
    for (let i = 1; i <= ticks; i++) {
      const r = tickActivePrayers(points, prayers, makeCtx(i), 30);
      points = r.state.points;
      prayers = r.state.prayers;
      events.push(...r.events.map((e) => e.type));
    }
    return { points, prayers, events };
  };

  it.each([
    [['stone_ward'], 20, 29],
    [['stone_ward'], 19, 30],
    [['iron_ward'], 10, 29],
    [['stone_ward', 'oak_arm'], 10, 29],
    [[], 100, 30],
  ])('%j over %s ticks -> %s points', (ids, ticks, expected) => {
    expect(run(ids, ticks, 30).points.current).toBe(expected);
  });

  it('emits prayerChanged only on whole-point changes', () => {
    expect(run(['stone_ward'], 40, 30).events).toEqual(['prayerChanged', 'prayerChanged']);
  });

  it('switches everything off at 0 with prayersDepleted', () => {
    const r = run(['iron_ward', 'oak_arm'], 100, 2);
    expect(r.points.current).toBe(0);
    expect(r.prayers.active).toEqual([]);
    expect(r.events.filter((e) => e === 'prayersDepleted')).toHaveLength(1);
  });
});

describe('rechargeAtAltar', () => {
  it('fills to max and emits prayerRecharged', () => {
    const r = rechargeAtAltar(pts(2), 12);
    expect(r.state.current).toBe(12);
    expect(r.events.map((e) => e.type)).toContain('prayerRecharged');
  });
});

describe('activeModifiers', () => {
  it.each([
    [[], { attackMult: 1, strengthMult: 1, defenceMult: 1, protectItems: 0 }],
    [['keen_edge'], { attackMult: 1.05, strengthMult: 1, defenceMult: 1, protectItems: 0 }],
    [
      ['razor_edge', 'ironbark_arm', 'iron_ward'],
      { attackMult: 1.1, strengthMult: 1.1, defenceMult: 1.1, protectItems: 0 },
    ],
    [['keepsake'], { attackMult: 1, strengthMult: 1, defenceMult: 1, protectItems: 1 }],
  ])('%j', (ids, expected) => {
    expect(combineModifiers(activeModifiers(on(ids)))).toMatchObject(expected);
  });

  it('quick_mend sets the regen interval', () => {
    expect(combineModifiers(activeModifiers(on(['quick_mend']))).hpRegenEveryTicks).toBe(50);
  });
});

describe('save', () => {
  it('points round-trip; active prayers are not persisted (reset to none)', () => {
    const s = pts(7);
    expect(deserializePrayerPoints(serializePrayerPoints(s), 10)).toEqual({ ok: true, value: s });
    expect(createActivePrayers().active).toEqual([]);
  });
});
