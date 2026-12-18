import { describe, expect, it } from 'vitest';
import { makeCtx, scriptedRng, seededRng } from '@test-utils/index';
import {
  COMBAT_GEAR,
  COMBAT_GEAR_ITEMS,
  HAMMER_ITEMS,
  SMITHING_TOOLS,
  createToolRegistry,
  hasTool,
} from '@core/equipment';
import { createItemRegistry } from '@core/items';
import {
  ALL_RECIPES,
  SMELTING_RECIPES,
  SMELT_FAIL_MESSAGE,
  SMITHING_ITEMS,
  SMITHING_RECIPES,
  canMake,
  createSmithingState,
  getSmithingRecipe,
  recipesFor,
  startSmithing,
  stopSmithing,
  successRate,
  tickSmithing,
} from './index';
import type { SmithingEnv, SmithingEvent, SmithingState } from './index';

const MINING_IDS = ['copper_ore', 'tin_ore', 'iron_ore', 'coal'];
const items = createItemRegistry([...SMITHING_ITEMS, ...COMBAT_GEAR_ITEMS, ...HAMMER_ITEMS]);
/** Ore ids are owned by mining and referenced by string only. */
const isKnown = (id: string): boolean => MINING_IDS.includes(id) || items.get(id) !== undefined;
const tools = createToolRegistry(SMITHING_TOOLS);

function env(inv: Record<string, number>, level = 99, hammer = true): SmithingEnv {
  return {
    level: () => level,
    count: (id) => inv[id] ?? 0,
    hasTool: (k) => hasTool(tools, k, hammer ? ['hammer'] : [], () => level),
    facilityActive: () => true,
  };
}
const get = (id: string) => getSmithingRecipe(id)!;

/** Run ticks, applying consume/gather to the inventory; returns all events. */
function run(
  recipeId: string,
  qty: number | null,
  inv: Record<string, number>,
  level: number,
  rng = seededRng(1),
  maxTicks = 500,
): { events: SmithingEvent[]; inv: Record<string, number>; state: SmithingState } {
  const r = get(recipeId);
  const e = env(inv, level);
  const started = startSmithing('obj', r.facility, recipeId, qty, e);
  if (!started.ok) throw new Error(started.error);
  let state = started.value.state;
  const events: SmithingEvent[] = [];
  for (let t = 1; t <= maxTicks && state.session; t++) {
    const res = tickSmithing(state, { tick: t, rng }, e);
    state = res.state;
    for (const ev of res.events) {
      events.push(ev);
      if (ev.type === 'itemConsumed') inv[ev.itemId] = (inv[ev.itemId] ?? 0) - ev.quantity;
      if (ev.type === 'itemGathered') inv[ev.itemId] = (inv[ev.itemId] ?? 0) + ev.quantity;
    }
  }
  return { events, inv, state };
}

describe('data', () => {
  it.each(ALL_RECIPES.map((r) => [r.id, r] as const))('%s refs exist', (_id, r) => {
    for (const id of [r.outputId, ...r.inputs.map((i) => i.itemId)]) expect(isKnown(id)).toBe(true);
    expect(items.get(r.outputId)).toBeDefined();
    expect(r.levelRequired).toBeLessThanOrEqual(99);
  });

  it('ids are unique and every smith output is gear in core/equipment', () => {
    expect(new Set(ALL_RECIPES.map((r) => r.id)).size).toBe(ALL_RECIPES.length);
    expect(SMITHING_RECIPES).toHaveLength(24);
    for (const r of SMITHING_RECIPES) expect(COMBAT_GEAR.get(r.outputId)).toBeDefined();
  });

  it('smelt recipes only use mining ids by string', () => {
    for (const r of SMELTING_RECIPES)
      for (const i of r.inputs) expect(MINING_IDS).toContain(i.itemId);
  });

  it('splits by facility', () => {
    expect(recipesFor('furnace')).toEqual(SMELTING_RECIPES);
    expect(recipesFor('anvil')).toEqual(SMITHING_RECIPES);
  });

  it.each([
    ['smith_bronze_dagger', 1, 12.5, 1],
    ['smith_bronze_platebody', 19, 62.5, 5],
    ['smith_iron_sword', 19, 25, 1],
    ['smith_iron_battleaxe', 25, 75, 3],
    ['smith_steel_platelegs', 46, 112.5, 3],
    ['smith_steel_platebody', 48, 187.5, 5],
  ])('%s level %i xp %f bars %i', (id, lvl, xp, bars) => {
    const r = get(id);
    expect([r.levelRequired, r.xp, r.inputs[0]!.quantity]).toEqual([lvl, xp, bars]);
  });

  it('gear bonuses increase by tier', () => {
    for (const kind of ['dagger', 'sword', 'helm', 'platebody']) {
      const b = ['bronze', 'iron', 'steel'].map((t) => COMBAT_GEAR.get(`${t}_${kind}`)!.bonuses);
      const score = (x: (typeof b)[0]) => x.attack + x.defence + x.meleeStrength;
      expect(score(b[0]!)).toBeLessThan(score(b[1]!));
      expect(score(b[1]!)).toBeLessThan(score(b[2]!));
    }
  });
});

describe('smelting', () => {
  it('bronze consumes copper + tin, gives a bar and 6.2 xp', () => {
    const { events, inv } = run('smelt_bronze_bar', 1, { copper_ore: 1, tin_ore: 1 }, 1);
    expect(inv).toMatchObject({ copper_ore: 0, tin_ore: 0, bronze_bar: 1 });
    expect(events.map((e) => e.type)).toContain('barSmelted');
    expect(events).toContainEqual(expect.objectContaining({ type: 'xpGranted', amount: 6.2 }));
  });

  it('steel needs 2 coal', () => {
    const r = get('smelt_steel_bar');
    const r1 = startSmithing('o', 'furnace', r.id, 1, env({ iron_ore: 1, coal: 1 }));
    expect(r1).toEqual({ ok: false, error: 'missingMaterials' });
    const { inv } = run(r.id, 1, { iron_ore: 1, coal: 2 }, 30);
    expect(inv).toMatchObject({ iron_ore: 0, coal: 0, steel_bar: 1 });
  });

  it('iron success: 50% at 15, ~80% at 45, certain at 99', () => {
    const r = get('smelt_iron_bar');
    expect(successRate(r, 15)).toBeCloseTo(0.5, 1);
    expect(successRate(r, 45)).toBeCloseTo(0.8, 1);
    expect(successRate(r, 99)).toBe(1);
  });

  it('iron failure consumes ore, gives nothing, no xp, with message', () => {
    const { events, inv } = run('smelt_iron_bar', 1, { iron_ore: 1 }, 15, scriptedRng([0.99]));
    expect(inv).toMatchObject({ iron_ore: 0 });
    expect(inv.iron_bar ?? 0).toBe(0);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'smeltFailed', message: SMELT_FAIL_MESSAGE }),
    );
    expect(events.some((e) => e.type === 'xpGranted')).toBe(false);
  });

  it('iron success rate at level 15 is about half over many seeded rolls', () => {
    const rng = seededRng(7);
    const r = get('smelt_iron_bar');
    let ok = 0;
    for (let i = 0; i < 2000; i++) if (rng.chance(successRate(r, 15))) ok++;
    expect(ok / 2000).toBeGreaterThan(0.45);
    expect(ok / 2000).toBeLessThan(0.55);
  });
});

describe('smithing', () => {
  it('needs a hammer, the level and enough bars', () => {
    const r = get('smith_bronze_platebody');
    const bars = { bronze_bar: 5 };
    expect(startSmithing('a', 'anvil', r.id, 1, env(bars, 99, false))).toEqual({
      ok: false,
      error: 'missingTool',
    });
    expect(startSmithing('a', 'anvil', r.id, 1, env(bars, 18))).toEqual({
      ok: false,
      error: 'levelTooLow',
    });
    expect(startSmithing('a', 'anvil', r.id, 1, env({ bronze_bar: 4 }, 99))).toEqual({
      ok: false,
      error: 'missingMaterials',
    });
    expect(startSmithing('a', 'furnace', r.id, 1, env(bars))).toEqual({
      ok: false,
      error: 'wrongFacility',
    });
    expect(startSmithing('a', 'anvil', 'nope', 1, env(bars)).ok).toBe(false);
  });

  it('consumes the bar count and grants the item and xp', () => {
    const { inv, events } = run('smith_bronze_platebody', 1, { bronze_bar: 5 }, 19);
    expect(inv).toMatchObject({ bronze_bar: 0, bronze_platebody: 1 });
    expect(events).toContainEqual(expect.objectContaining({ type: 'itemSmithed' }));
    expect(events).toContainEqual(expect.objectContaining({ type: 'xpGranted', amount: 62.5 }));
  });

  it('make all stops when out of materials', () => {
    const { inv, state, events } = run('smith_bronze_dagger', null, { bronze_bar: 3 }, 1);
    expect(inv).toMatchObject({ bronze_bar: 0, bronze_dagger: 3 });
    expect(state.session).toBeNull();
    expect(events.at(-1)).toMatchObject({ type: 'smithingStopped', reason: 'missingMaterials' });
  });

  it('make X stops at X', () => {
    const { inv, events } = run('smith_bronze_dagger', 2, { bronze_bar: 5 }, 1);
    expect(inv).toMatchObject({ bronze_bar: 3, bronze_dagger: 2 });
    expect(events.at(-1)).toMatchObject({ reason: 'done' });
  });

  it('takes ticksPerAction ticks per item', () => {
    const e = env({ bronze_bar: 2 });
    const s = startSmithing('a', 'anvil', 'smith_bronze_dagger', 1, e);
    if (!s.ok) throw new Error();
    let st = s.value.state;
    for (let i = 0; i < 4; i++) {
      const r = tickSmithing(st, makeCtx(), e);
      expect(r.events).toEqual([]);
      st = r.state;
    }
    expect(tickSmithing(st, makeCtx(), e).events.length).toBeGreaterThan(0);
  });

  it('stops when the facility is gone; cancel is a no-op when idle', () => {
    const e = { ...env({ bronze_bar: 2 }), facilityActive: () => false };
    const s = startSmithing('a', 'anvil', 'smith_bronze_dagger', null, env({ bronze_bar: 2 }));
    if (!s.ok) throw new Error();
    expect(tickSmithing(s.value.state, makeCtx(), e).events[0]).toMatchObject({
      reason: 'facilityGone',
    });
    const idle = createSmithingState();
    expect(stopSmithing(idle).state).toBe(idle);
    expect(stopSmithing(s.value.state).events[0]).toMatchObject({ reason: 'cancelled' });
  });
});

describe('canMake lock reasons', () => {
  it('uses the Requirement evaluator text', () => {
    const res = canMake(get('smith_iron_sword'), env({}, 3, false));
    expect(res.ok).toBe(false);
    expect(res.reasons[0]).toBe('Requires Smithing 19 (you: 3)');
    expect(res.reasons).toContain('Requires a hammer');
    expect(res.reasons).toContain('Requires 1 iron bar (you: 0)');
  });
  it('ok when all met', () => {
    expect(canMake(get('smith_bronze_dagger'), env({ bronze_bar: 1 }, 1))).toMatchObject({
      ok: true,
      reasons: [],
    });
  });
});
