import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_DEFS,
  ACHIEVEMENTS_SAVE_KEY,
  achievementList,
  applyEvents,
  defaultAchievements,
  deserializeAchievements,
  selectTitle,
  serializeAchievements,
} from './index';
import type { AchievementCtx } from './index';

const ctx = (o: { wc?: number; qp?: number } = {}): AchievementCtx => ({
  tick: 7,
  skillLevel: () => o.wc ?? 1,
  totalLevel: () => 10,
  questPoints: () => o.qp ?? 0,
  questDone: () => false,
  flag: () => false,
});
const gain = (qty: number, item = 'logs') => ({ type: 'itemGained', item, qty });

describe('achievements', () => {
  it('counts matching events only and caps at the target', () => {
    let r = applyEvents(
      ACHIEVEMENT_DEFS,
      defaultAchievements(),
      [gain(4), gain(3, 'ore'), { type: 'x' }],
      ctx(),
    );
    expect(r.state.byId.logs_100).toEqual({ progress: 4, done: false });
    r = applyEvents(ACHIEVEMENT_DEFS, r.state, [gain(200)], ctx());
    expect(r.state.byId.logs_100).toEqual({ progress: 100, done: true, doneTick: 7 });
  });

  it('state conditions are re-checked from ctx', () => {
    const r = applyEvents(ACHIEVEMENT_DEFS, defaultAchievements(), [], ctx({ wc: 30 }));
    expect(r.state.byId.woodcutting_30?.done).toBe(true);
    expect(r.state.titles).toContain('the Faithful');
  });

  it('unlocks once and emits reward', () => {
    const a = applyEvents(ACHIEVEMENT_DEFS, defaultAchievements(), [gain(1)], ctx());
    expect(a.events).toEqual([
      { type: 'achievementUnlocked', id: 'first_logs', reward: { coins: 10 } },
    ]);
    const b = applyEvents(ACHIEVEMENT_DEFS, a.state, [gain(1)], ctx());
    expect(b.events.map((e) => e.id)).not.toContain('first_logs');
  });

  it('lists progress text, secrets and totals', () => {
    const s = applyEvents(
      ACHIEVEMENT_DEFS,
      defaultAchievements(),
      [gain(3), gain(50, 'logs')],
      ctx(),
    ).state;
    const l = achievementList(ACHIEVEMENT_DEFS, s, ctx({ wc: 5 }));
    const all = l.groups.flatMap((g) => g.entries);
    expect(all.find((e) => e.id === 'logs_100')?.progressText).toBe('53/100');
    expect(all.find((e) => e.id === 'woodcutting_30')?.progressText).toBe(
      'Requires Woodcutting 30 (you: 5)',
    );
    const secret = all.find((e) => e.id === 'secret_wolf');
    expect(secret?.name).toBe('???');
    expect(l.totalText).toBe(`${l.done}/${ACHIEVEMENT_DEFS.length} complete`);
    expect(l.groups.map((g) => g.category)).toEqual([
      'skills',
      'combat',
      'quests',
      'exploration',
      'misc',
    ]);
  });

  it('round-trips, defaults and rejects untrusted data', () => {
    expect(ACHIEVEMENTS_SAVE_KEY).toBe('achievements');
    const s = applyEvents(
      ACHIEVEMENT_DEFS,
      defaultAchievements(),
      [gain(1)],
      ctx({ wc: 30 }),
    ).state;
    expect(
      deserializeAchievements(
        JSON.parse(JSON.stringify(serializeAchievements(selectTitle(s, 'the Faithful')))),
      ),
    ).toEqual(selectTitle(s, 'the Faithful'));
    expect(deserializeAchievements(null)).toEqual(defaultAchievements());
    const bad = deserializeAchievements({
      byId: {
        Bad: { progress: 1 },
        ok: { progress: -1 },
        fine: { progress: 2.7, done: 'yes' },
        __proto__: { progress: 1 },
      },
      titles: [5, 'A', 'A'],
      selectedTitle: 'Nope',
    });
    expect(bad).toEqual({
      byId: { fine: { progress: 2, done: false } },
      titles: ['A'],
      selectedTitle: null,
    });
  });

  it('def ids are unique, 3-4+ secrets, rewards and referenced ids exist', () => {
    const ids = ACHIEVEMENT_DEFS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ACHIEVEMENT_DEFS.filter((d) => d.secret).length).toBeGreaterThanOrEqual(3);
    // Hard-coded known ids (features cannot import each other); an app-level ref test should
    // check these against the real registries.
    const items = new Set([
      'cooked_chicken',
      'goblin_charm',
      'logs',
      'copper_ore',
      'raw_shrimp',
      'bronze_bar',
      'shrimps',
      'big_bones',
    ]);
    const monsters = new Set([
      'chicken',
      'rat',
      'goblin',
      'giant_spider',
      'bandit',
      'wolf',
      'skeleton',
    ]);
    const skills = new Set([
      'attack',
      'strength',
      'defence',
      'hitpoints',
      'prayer',
      'cooking',
      'woodcutting',
      'fishing',
      'mining',
      'smithing',
    ]);
    const quests = new Set(['the_camp_leader']);
    for (const d of ACHIEVEMENT_DEFS) {
      for (const i of d.reward?.items ?? []) expect(items.has(i.id), d.id).toBe(true);
      for (const x of d.reward?.xp ?? []) expect(skills.has(x.skill), d.id).toBe(true);
      const c = d.condition;
      if (c.kind === 'skillLevel') expect(skills.has(c.skill), d.id).toBe(true);
      if (c.kind === 'questComplete') expect(quests.has(c.questId), d.id).toBe(true);
      if (c.kind === 'count') {
        const w = c.event.where ?? {};
        if (typeof w.item === 'string') expect(items.has(w.item), d.id).toBe(true);
        if (typeof w.monster === 'string') expect(monsters.has(w.monster), d.id).toBe(true);
      }
    }
  });

  it('every count achievement completes from a realistic event', () => {
    for (const d of ACHIEVEMENT_DEFS) {
      if (d.condition.kind !== 'count') continue;
      const m = d.condition.event;
      const ev = {
        type: m.type,
        ...(m.where ?? {}),
        ...(m.amountKey ? { [m.amountKey]: d.condition.target } : {}),
      };
      const n = m.amountKey ? 1 : d.condition.target;
      const r = applyEvents(ACHIEVEMENT_DEFS, defaultAchievements(), Array(n).fill(ev), ctx());
      expect(r.state.byId[d.id]?.done, d.id).toBe(true);
    }
  });
});
