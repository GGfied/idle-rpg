import { describe, expect, it } from 'vitest';
import { countItem } from '@core/inventory';
import { createItemRegistry, defineItems } from '@core/items';
import { makeCtx, withInventory } from '@test-utils/index';
import { BONE_XP, BURY_DELAY_TICKS, buryBones, createBuryState, itemOptions } from './index';

const bag = (itemId: string, quantity = 2) => withInventory([{ itemId, quantity }]);

describe('buryBones', () => {
  it.each(Object.entries(BONE_XP))('%s grants %s xp and consumes one', (id, xp) => {
    const r = buryBones(bag(id), createBuryState(), id, makeCtx(5));
    if (!r.ok) throw new Error(r.error);
    expect(countItem(r.value.inventory, id)).toBe(1);
    expect(r.value.events).toEqual([
      { type: 'bonesBuried', itemId: id, xp },
      { type: 'xpGranted', skill: 'prayer', amount: xp, source: id },
    ]);
  });

  it.each([
    [0, false],
    [1, false],
    [BURY_DELAY_TICKS - 1, false],
    [BURY_DELAY_TICKS, true],
    [BURY_DELAY_TICKS + 5, true],
  ])('second bury %s ticks after the first allowed: %s', (gap, allowed) => {
    const first = buryBones(bag('bones'), createBuryState(), 'bones', makeCtx(10));
    if (!first.ok) throw new Error(first.error);
    const second = buryBones(first.value.inventory, first.value.bury, 'bones', makeCtx(10 + gap));
    expect(second.ok).toBe(allowed);
  });

  it.each([
    ['logs', 'notBones'],
    ['nonsense', 'notBones'],
    ['toString', 'notBones'],
  ])('non-bone %s -> %s', (id, error) => {
    const r = buryBones(bag(id), createBuryState(), id, makeCtx());
    expect(r).toEqual({ ok: false, error });
  });

  it('bone not in the bag -> missing, no state change', () => {
    const r = buryBones(bag('big_bones'), createBuryState(), 'bones', makeCtx());
    expect(r).toEqual({ ok: false, error: 'missing' });
  });
});

describe('itemOptions', () => {
  it.each([
    ['bones', ['Bury']],
    ['big_bones', ['Bury']],
    ['feather', []],
  ])('%s -> %j', (id, expected) => {
    expect(itemOptions(id)).toEqual(expected);
  });
});

describe('BONE_XP ids', () => {
  // A feature may not import monsters; the check against the real registry belongs in app/integration.test.ts
  // (contentRefs(CONTENT.items, { prayerBones: Object.keys(BONE_XP) })). Here: ids are well-formed and
  // resolve in a registry built from them, and the OSRS values for bones/big_bones hold.
  it('ids are snake_case and resolve in a registry', () => {
    const ids = Object.keys(BONE_XP);
    const reg = createItemRegistry(
      defineItems(ids.map((id) => ({ id, name: id, examine: id, value: 1, stackable: false }))),
    );
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9_]*$/);
    for (const id of ids) expect(reg.has(id), id).toBe(true);
  });

  it.each([
    ['bones', 4.5],
    ['big_bones', 15],
  ])('%s is %s xp', (id, xp) => {
    expect(BONE_XP[id]).toBe(xp);
  });
});
