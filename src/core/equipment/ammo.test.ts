import { describe, expect, it } from 'vitest';
import { createInventory, INVENTORY_SIZE } from '@core/inventory';
import { createItemRegistry, defineItems } from '@core/items';
import {
  COMBAT_GEAR,
  EQUIPMENT_SLOTS,
  createEquipment,
  defineEquipment,
  deserializeEquipment,
  equip,
  serializeEquipment,
  unequip,
} from './index';
import type { EquippableDef } from './index';

const mk = (id: string): EquippableDef => ({
  itemId: id,
  slot: 'ammo',
  requirements: [],
  bonuses: { attack: 0, defence: 0, meleeStrength: 0 },
});
const defs = defineEquipment([...COMBAT_GEAR.values(), mk('test_ammo_a'), mk('test_ammo_b')]);
const items = createItemRegistry(
  defineItems(
    ['test_ammo_a', 'test_ammo_b', 'filler', 'bronze_dagger'].map((id) => ({
      id,
      name: id,
      value: 1,
      examine: 'x',
      stackable: id.startsWith('test_ammo') || id === 'filler',
    })) as never,
  ),
);
const L = { attack: 1, defence: 1 };
const inv = (...s: [string, number][]) =>
  createInventory(s.map(([itemId, quantity]) => ({ itemId, quantity })));
const count = (i: ReturnType<typeof inv>, id: string) =>
  i.slots.reduce((n, s) => (s?.itemId === id ? n + s.quantity : n), 0);

describe('ammo slot', () => {
  it('exists and starts empty', () => {
    expect(EQUIPMENT_SLOTS).toContain('ammo');
    expect(createEquipment()).toMatchObject({ ammo: null, ammoCount: 0 });
  });

  it('equips the whole stack, merges same id, swaps different id', () => {
    let r = equip(createEquipment(), inv(['test_ammo_a', 40]), 'test_ammo_a', L, defs, items);
    if (!r.ok) throw new Error('equip');
    expect(r.value.state).toMatchObject({ ammo: 'test_ammo_a', ammoCount: 40 });
    expect(count(r.value.inventory, 'test_ammo_a')).toBe(0);
    r = equip(r.value.state, inv(['test_ammo_a', 10]), 'test_ammo_a', L, defs, items);
    if (!r.ok) throw new Error('merge');
    expect(r.value.state.ammoCount).toBe(50);
    r = equip(r.value.state, inv(['test_ammo_b', 7]), 'test_ammo_b', L, defs, items);
    if (!r.ok) throw new Error('swap');
    expect(r.value.state).toMatchObject({ ammo: 'test_ammo_b', ammoCount: 7 });
    expect(count(r.value.inventory, 'test_ammo_a')).toBe(50);
  });

  it('unequip returns the stack; fails cleanly when full', () => {
    const s = { ...createEquipment(), ammo: 'test_ammo_a', ammoCount: 25 };
    const r = unequip(s, inv(), 'ammo', items);
    if (!r.ok) throw new Error('unequip');
    expect(count(r.value.inventory, 'test_ammo_a')).toBe(25);
    expect(r.value.state).toMatchObject({ ammo: null, ammoCount: 0 });
    const full = createInventory(
      Array.from({ length: INVENTORY_SIZE }, () => ({ itemId: 'filler', quantity: 1 })),
    );
    const f = unequip(s, full, 'ammo', items);
    expect(!f.ok && f.error).toBe('inventoryFull');
  });

  it('non-ammo items cannot go in the ammo slot', () => {
    const s = equip(createEquipment(), inv(['bronze_dagger', 1]), 'bronze_dagger', L, defs, items);
    expect(s.ok && s.value.state.ammo).toBeNull();
    expect(() => defineEquipment([{ ...mk('x_y'), slot: 'ammo', attackSpeedTicks: 4 }])).toThrow();
  });

  it('save round-trips; old save without ammo loads empty', () => {
    const s = { ...createEquipment(), ammo: 'test_ammo_a', ammoCount: 12 };
    const r = deserializeEquipment(serializeEquipment(s), defs);
    expect(r.ok && r.value).toEqual(s);
    const old = deserializeEquipment({ weapon: 'iron_sword' }, defs);
    expect(old.ok && old.value).toMatchObject({ weapon: 'iron_sword', ammo: null, ammoCount: 0 });
    const bad = deserializeEquipment({ ammo: 'test_ammo_a', ammoCount: -3 }, defs);
    expect(bad.ok && bad.value).toMatchObject({ ammo: null, ammoCount: 0 });
  });
});
