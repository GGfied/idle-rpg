import { describe, expect, it } from 'vitest';
import { createInventory, INVENTORY_SIZE } from '@core/inventory';
import { createItemRegistry } from '@core/items';
import {
  COMBAT_GEAR,
  COMBAT_GEAR_ITEMS,
  createEquipment,
  defineEquipment,
  deserializeEquipment,
  equip,
  serializeEquipment,
  totalBonuses,
  unequip,
  weaponSpeed,
  EQUIPMENT_SLOTS,
} from './index';
import type { EquipmentState } from './index';

const items = createItemRegistry(COMBAT_GEAR_ITEMS);
const inv = (...ids: string[]) => createInventory(ids.map((itemId) => ({ itemId, quantity: 1 })));
const full = () =>
  createInventory(
    Array.from({ length: INVENTORY_SIZE }, () => ({ itemId: 'bronze_dagger', quantity: 1 })),
  );
const L = { attack: 1, defence: 1 };
const worn = (over: Partial<EquipmentState>): EquipmentState => ({ ...createEquipment(), ...over });
const twoH = defineEquipment(
  [...COMBAT_GEAR.values()].map((d) =>
    d.itemId === 'bronze_battleaxe' ? { ...d, twoHanded: true } : d,
  ),
);
const run = (s: EquipmentState, i: ReturnType<typeof inv>, id: string, lv = L) =>
  equip(s, i, id, lv, COMBAT_GEAR, items);

describe('equip', () => {
  it('equips into an empty slot', () => {
    const r = run(createEquipment(), inv('bronze_sword'), 'bronze_sword');
    expect(r.ok && r.value.state.weapon).toBe('bronze_sword');
    expect(r.ok && r.value.inventory.slots.every((s) => s === null)).toBe(true);
  });
  it('swaps with the worn item', () => {
    const r = run(worn({ weapon: 'bronze_dagger' }), inv('bronze_sword'), 'bronze_sword');
    expect(r.ok && r.value.state.weapon).toBe('bronze_sword');
    expect(r.ok && r.value.inventory.slots[0]?.itemId).toBe('bronze_dagger');
  });
  it('swaps in a full inventory (freed slot is reused)', () => {
    const f = full();
    f.slots[0] = { itemId: 'bronze_sword', quantity: 1 };
    const r = run(worn({ weapon: 'bronze_dagger' }), f, 'bronze_sword');
    expect(r.ok).toBe(true);
  });
  it.each([
    ['unknown', 'bronze_axe', 'notEquippable'],
    ['not carried', 'bronze_mace', 'notInInventory'],
  ])('fails: %s', (_n, id, error) => {
    const r = run(createEquipment(), inv('bronze_sword'), id);
    expect(!r.ok && r.error).toBe(error);
  });
  it.each([
    ['iron_sword', { attack: 4, defence: 99 }, false],
    ['iron_sword', { attack: 5, defence: 1 }, true],
    ['iron_helm', { attack: 99, defence: 4 }, false],
    ['iron_helm', { attack: 1, defence: 5 }, true],
  ])('requirement %s at %j -> ok %s', (id, lv, okExpected) => {
    const r = run(createEquipment(), inv(id), id, lv);
    expect(r.ok).toBe(okExpected);
    if (!r.ok) expect(r.error).toBe('requirementNotMet');
  });
  it('two-handed clears the shield and returns it', () => {
    const r = equip(
      worn({ shield: 'bronze_kiteshield' }),
      inv('bronze_battleaxe'),
      'bronze_battleaxe',
      L,
      twoH,
      items,
    );
    expect(r.ok && r.value.state.shield).toBeNull();
    expect(r.ok && r.value.state.weapon).toBe('bronze_battleaxe');
    expect(r.ok && r.value.inventory.slots[0]?.itemId).toBe('bronze_kiteshield');
  });
  it('shield with a two-handed weapon removes the weapon', () => {
    const r = equip(
      worn({ weapon: 'bronze_battleaxe' }),
      inv('bronze_kiteshield'),
      'bronze_kiteshield',
      L,
      twoH,
      items,
    );
    expect(r.ok && r.value.state.weapon).toBeNull();
    expect(r.ok && r.value.inventory.slots[0]?.itemId).toBe('bronze_battleaxe');
  });
  it('two-handed needing two spaces fails with a full inventory, unchanged', () => {
    const f = full();
    f.slots[0] = { itemId: 'bronze_battleaxe', quantity: 1 };
    const r = equip(
      worn({ weapon: 'bronze_sword', shield: 'bronze_kiteshield' }),
      f,
      'bronze_battleaxe',
      L,
      twoH,
      items,
    );
    expect(!r.ok && r.error).toBe('inventoryFull');
  });
});

describe('unequip', () => {
  it('returns the item to the inventory', () => {
    const r = unequip(worn({ head: 'bronze_helm' }), inv(), 'head', items);
    expect(r.ok && r.value.state.head).toBeNull();
    expect(r.ok && r.value.inventory.slots[0]?.itemId).toBe('bronze_helm');
  });
  it('fails on an empty slot or full inventory', () => {
    const a = unequip(createEquipment(), inv(), 'head', items);
    const b = unequip(worn({ head: 'bronze_helm' }), full(), 'head', items);
    expect(!a.ok && a.error).toBe('emptySlot');
    expect(!b.ok && b.error).toBe('inventoryFull');
  });
});

describe('totals', () => {
  it('sums worn bonuses and defaults to zero', () => {
    expect(totalBonuses(createEquipment(), COMBAT_GEAR)).toEqual({
      attack: 0,
      defence: 0,
      meleeStrength: 0,
    });
    const s = worn({
      weapon: 'iron_sword',
      head: 'iron_helm',
      body: 'bronze_platebody',
      shield: 'iron_kiteshield',
    });
    expect(totalBonuses(s, COMBAT_GEAR)).toEqual({
      attack: 9,
      defence: 6 + 8 + 9,
      meleeStrength: 7,
    });
  });
  it('weaponSpeed: fists 4, weapon speed otherwise', () => {
    expect(weaponSpeed(createEquipment(), COMBAT_GEAR)).toBe(4);
    expect(weaponSpeed(worn({ weapon: 'iron_mace' }), COMBAT_GEAR)).toBe(5);
    expect(weaponSpeed(worn({ weapon: 'steel_battleaxe' }), COMBAT_GEAR)).toBe(6);
  });
});

describe('starter data', () => {
  it('every def has an item, valid slot, speed only on weapons, requirement levels 1..99', () => {
    for (const d of COMBAT_GEAR.values()) {
      expect(items.has(d.itemId)).toBe(true);
      expect(EQUIPMENT_SLOTS).toContain(d.slot);
      expect(d.attackSpeedTicks !== undefined).toBe(d.slot === 'weapon');
      for (const r of d.requirements) {
        expect(
          r.type === 'questPoints' || (r.type === 'skillLevel' && r.level >= 1 && r.level <= 99),
        ).toBe(true);
      }
    }
    expect(COMBAT_GEAR.size).toBe(COMBAT_GEAR_ITEMS.length);
    expect(COMBAT_GEAR_ITEMS.every((i) => !i.stackable && i.examine !== '')).toBe(true);
  });
  it('rejects bad defs', () => {
    const d = COMBAT_GEAR.get('bronze_helm') as never;
    expect(() => defineEquipment([d, d])).toThrow(/Duplicate/);
    expect(() => defineEquipment([{ ...(d as object), attackSpeedTicks: 4 } as never])).toThrow();
    expect(() => defineEquipment([{ ...(d as object), slot: 'weapon' } as never])).toThrow();
  });
});

describe('save', () => {
  it('round-trips and drops junk', () => {
    const s = worn({ weapon: 'iron_sword', head: 'iron_helm' });
    const r = deserializeEquipment(serializeEquipment(s), COMBAT_GEAR);
    expect(r.ok && r.value).toEqual(s);
    const j = deserializeEquipment(
      { weapon: 'nope', head: 'iron_sword', body: 5, shield: 'iron_kiteshield', __proto__: 1 },
      COMBAT_GEAR,
    );
    expect(j.ok && j.value).toEqual(worn({ shield: 'iron_kiteshield' }));
    expect(deserializeEquipment(null, COMBAT_GEAR).ok).toBe(false);
    expect(deserializeEquipment([], COMBAT_GEAR).ok).toBe(false);
  });
});

describe("Wayfarer's cape", () => {
  it('is defined as an untradeable-style non-stackable cape item', () => {
    const item = COMBAT_GEAR_ITEMS.find((i) => i.id === 'wayfarers_cape');
    expect(item?.stackable).toBe(false);
    expect(COMBAT_GEAR.get('wayfarers_cape')?.slot).toBe('cape');
  });
  it.each([
    [17, false],
    [18, true],
  ])('with %i quest points equip ok = %s', (qp, ok) => {
    const r = equip(
      createEquipment(),
      inv('wayfarers_cape'),
      'wayfarers_cape',
      L,
      COMBAT_GEAR,
      items,
      qp,
    );
    expect(r.ok).toBe(ok);
    if (!r.ok) expect(r.error).toBe('requirementNotMet');
  });
  it('is blocked by default (no quest points passed)', () => {
    const r = run(createEquipment(), inv('wayfarers_cape'), 'wayfarers_cape');
    expect(r.ok).toBe(false);
  });
});
