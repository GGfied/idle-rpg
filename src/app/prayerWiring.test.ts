import { describe, expect, it } from 'vitest';
import { getLevel } from '@core/progression';
import { seededRng } from '@test-utils/index';
import { ALTAR_MESSAGES } from '@features/facilities';
import { HP_REGEN_INTERVAL_TICKS } from '@features/combat';
import { CONTENT } from '@app/registry';
import type { AppEvent } from '@app/registry';
import { attackMonster } from '@app/game/combatActions';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';
import { createAppStore } from '@app/store';

const withPrayerXp = (g: GameState, xp: number, current?: number): GameState => ({
  ...g,
  progression: { ...g.progression, xp: { ...g.progression.xp, prayer: xp } },
  prayer: { current: current ?? g.prayer.current },
});
/** Prayer level ~30 (enough for every prayer). */
const PRAYER_XP = 20_000;
const rich = (): GameState => withPrayerXp(newGame(CONTENT), PRAYER_XP, 30);
const types = (e: AppEvent[]): string[] => e.map((x) => x.type);

function run(g: GameState, ticks: number, from = 1) {
  const rng = seededRng(7);
  let s = g;
  const events: AppEvent[] = [];
  for (let t = from; t < from + ticks; t++) {
    const r = step(s, { tick: t, rng });
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

function toggle(g: GameState, id: string) {
  const store = createAppStore(g);
  const events: AppEvent[] = [];
  store.getState().onEvents((e) => events.push(...e));
  const res = store.getState().togglePrayer(id);
  return { store, res, events, game: () => store.getState().game };
}

describe('prayer wiring through the real step()', { timeout: 30_000 }, () => {
  it('toggle on drains points over ticks; running dry switches everything off', () => {
    const { store, res, events } = toggle(withPrayerXp(newGame(CONTENT), PRAYER_XP, 1), 'oak_arm');
    expect(res.ok).toBe(true);
    expect(events.filter((e) => e.type === 'prayerActivated')).toEqual([
      { type: 'prayerActivated', id: 'oak_arm' },
    ]);
    const g = store.getState().game;
    expect(g.activePrayers.active).toEqual(['oak_arm']);
    const mid = run(g, 5);
    expect(mid.s.activePrayers.active).toEqual(['oak_arm']);
    const end = run(mid.s, 80, 6);
    expect(end.s.prayer.current).toBe(0);
    expect(end.s.activePrayers.active).toEqual([]);
    expect(types(end.events)).toContain('prayersDepleted');
    expect(end.events).toContainEqual({ type: 'prayerDeactivated', id: 'oak_arm' });
    expect(end.s.chat.some((l) => l.text === 'You have run out of prayer points.')).toBe(true);
  });

  it('a prayer of the same group replaces the first, with both events', () => {
    const a = toggle(rich(), 'oak_arm');
    const events: AppEvent[] = [];
    a.store.getState().onEvents((e) => events.push(...e));
    a.store.getState().togglePrayer('ironbark_arm');
    expect(a.game().activePrayers.active).toEqual(['ironbark_arm']);
    expect(events).toEqual([
      { type: 'prayerDeactivated', id: 'oak_arm' },
      { type: 'prayerActivated', id: 'ironbark_arm' },
    ]);
  });

  it('a locked prayer returns its requirement text and says it in chat', () => {
    const r = toggle(newGame(CONTENT), 'quick_mend');
    expect(r.res.ok).toBe(false);
    expect(r.res.text).toContain('Prayer 22');
    expect(r.game().activePrayers.active).toEqual([]);
    expect(r.game().chat.some((l) => l.text === r.res.text)).toBe(true);
    expect(r.events).toEqual([]);
  });

  it('setPrayers replaces the set, [] turns all off, locked ids are skipped with chat', () => {
    const store = createAppStore(rich());
    const events: AppEvent[] = [];
    store.getState().onEvents((e) => events.push(...e));
    store.getState().setPrayers(['oak_arm', 'stone_ward']);
    expect(store.getState().game.activePrayers.active).toEqual(['oak_arm', 'stone_ward']);
    store.getState().setPrayers([]);
    expect(store.getState().game.activePrayers.active).toEqual([]);
    expect(events.filter((e) => e.type === 'prayerDeactivated')).toHaveLength(2);
    const low = createAppStore(newGame(CONTENT));
    low.getState().setPrayers(['oak_arm', 'stone_ward']);
    expect(low.getState().game.activePrayers.active).toEqual(['stone_ward']);
    expect(low.getState().game.chat.length).toBeGreaterThan(0);
  });

  it('quick_mend speeds hp regeneration', () => {
    const hurt = (g: GameState): GameState => ({ ...g, hp: { current: 1, regenTicks: 0 } });
    const off = run(hurt(rich()), HP_REGEN_INTERVAL_TICKS - 1);
    const on = run(
      hurt({ ...rich(), activePrayers: { active: ['quick_mend'], drainAcc: 0 } }),
      HP_REGEN_INTERVAL_TICKS - 1,
    );
    expect(off.s.hp.current).toBe(1);
    expect(on.s.hp.current).toBeGreaterThan(1);
  });

  it('a strength prayer raises the max hit in a fight (modifiers reach combat)', () => {
    const maxHit = (active: string[]): number => {
      const base = rich();
      const strong: GameState = {
        ...base,
        progression: { ...base.progression, xp: { ...base.progression.xp, strength: 2_000_000 } },
        activePrayers: { active, drainAcc: 0 },
      };
      const warm = step(strong, { tick: 1, rng: seededRng(1) }).state;
      const inst = Object.values(warm.monsters.instances).find((m) => m.defId === 'goblin')!;
      const pos = { x: warm.movement.position.x + 1, y: warm.movement.position.y };
      const placed = { ...inst, pos, home: pos, hp: 1_000_000, mode: 'idle' as const };
      let s: GameState = {
        ...warm,
        prayer: { current: 1_000 },
        monsters: {
          ...warm.monsters,
          instances: { ...warm.monsters.instances, [inst.id]: placed },
        },
      };
      s = attackMonster(s, CONTENT, inst.id);
      const rng = seededRng(11);
      let best = 0;
      for (let t = 2; t < 600; t++) {
        const r = step({ ...s, hp: { ...s.hp, current: 99 } }, { tick: t, rng });
        s = r.state;
        for (const e of r.events)
          if (e.type === 'hitLanded' && e.attacker.kind === 'player')
            best = Math.max(best, e.damage);
      }
      return best;
    };
    expect(maxHit(['ironbark_arm'])).toBeGreaterThan(maxHit([]));
  });

  it('the altar refills prayer points and says so; already full says that', () => {
    const base = withPrayerXp(newGame(CONTENT), PRAYER_XP, 3);
    const altar = CONTENT.objects.get('village_altar')!;
    const at: GameState = {
      ...base,
      movement: { ...base.movement, position: { x: altar.x - 1, y: altar.y } },
      pendingFacility: { kind: 'altar', objectId: 'village_altar', optionId: 'pray_at' },
    };
    const r = step(at, { tick: 1, rng: seededRng(2) });
    expect(r.state.prayer.current).toBe(getLevel(r.state.progression, 'prayer'));
    expect(types(r.events)).toContain('prayerRecharged');
    expect(r.state.chat.some((l) => l.text === ALTAR_MESSAGES.recharged)).toBe(true);
    const again = step(
      { ...r.state, pendingFacility: at.pendingFacility },
      { tick: 2, rng: seededRng(2) },
    );
    expect(again.state.chat.at(-1)?.text).toBe(ALTAR_MESSAGES.alreadyFull);
  });

  it('dying switches every prayer off', () => {
    const g: GameState = {
      ...rich(),
      activePrayers: { active: ['oak_arm', 'stone_ward'], drainAcc: 0 },
      hp: { current: 0, regenTicks: 0 },
    };
    const r = run(g, 3);
    expect(r.s.activePrayers.active).toEqual([]);
    expect(r.events.filter((e) => e.type === 'prayerDeactivated')).toHaveLength(2);
  });
});
