import { evaluateRequirement } from '@core/contracts';
import type { CombatBonuses } from '@core/contracts';
import { addItem, removeItem } from '@core/inventory';
import type { InventoryState } from '@core/inventory';
import type { ItemRegistry } from '@core/items';
import { err, findDuplicates, isValidId, ok } from '@core/utils';
import type { Result } from '@core/utils';
import {
  EQUIPMENT_SLOTS,
  UNARMED_SPEED_TICKS,
  type EquipError,
  type EquipmentSlot,
  type EquipmentState,
  type EquipmentTable,
  type EquippableDef,
  type UnequipError,
} from './gearTypes';

export function createEquipment(): EquipmentState {
  return {
    ...(Object.fromEntries(EQUIPMENT_SLOTS.map((s) => [s, null])) as Record<EquipmentSlot, null>),
    ammoCount: 0,
  };
}

/** Validates equipment defs at load time. Throws with a clear message. */
export function defineEquipment(defs: readonly EquippableDef[]): EquipmentTable {
  const dupes = findDuplicates(defs.map((d) => d.itemId));
  if (dupes.length > 0) throw new Error(`Duplicate equipment item ids: ${dupes.join(', ')}`);
  for (const d of defs) {
    if (!isValidId(d.itemId)) throw new Error(`Invalid equipment item id "${d.itemId}"`);
    if (!EQUIPMENT_SLOTS.includes(d.slot)) throw new Error(`"${d.itemId}" has unknown slot`);
    if (d.attackSpeedTicks !== undefined) {
      if (d.slot !== 'weapon') throw new Error(`"${d.itemId}": only weapons have attack speed`);
      if (!Number.isInteger(d.attackSpeedTicks) || d.attackSpeedTicks < 1) {
        throw new Error(`"${d.itemId}" has invalid attackSpeedTicks`);
      }
    }
    if (d.slot === 'weapon' && d.attackSpeedTicks === undefined) {
      throw new Error(`Weapon "${d.itemId}" needs attackSpeedTicks`);
    }
    if (d.twoHanded && d.slot !== 'weapon')
      throw new Error(`"${d.itemId}": twoHanded needs weapon`);
    for (const v of Object.values(d.bonuses)) {
      if (!Number.isFinite(v)) throw new Error(`"${d.itemId}" has a non-finite bonus`);
    }
  }
  return new Map(defs.map((d) => [d.itemId, d]));
}

export interface EquipResult {
  state: EquipmentState;
  inventory: InventoryState;
}

/** Swaps `itemId` from the inventory into its slot. Displaced items return to the inventory. */
export function equip(
  state: EquipmentState,
  inventory: InventoryState,
  itemId: string,
  levels: Readonly<Record<string, number>>,
  defs: EquipmentTable,
  items: ItemRegistry,
  questPoints = 0,
): Result<EquipResult, EquipError> {
  const def = defs.get(itemId);
  if (!def) return err('notEquippable');
  if (!inventory.slots.some((s) => s?.itemId === itemId)) return err('notInInventory');
  const ctx = {
    skillLevel: (id: string) => levels[id] ?? 1,
    itemCount: () => 0,
    questDone: () => false,
    flag: () => false,
    questPoints: () => questPoints,
  };
  if (def.requirements.some((r) => !evaluateRequirement(r, ctx).met)) {
    return err('requirementNotMet');
  }
  const displaced: { id: string; qty: number }[] = [];
  const next: EquipmentState = { ...state };
  const take = (slot: EquipmentSlot): void => {
    const id = next[slot];
    if (id) displaced.push({ id, qty: slot === 'ammo' ? next.ammoCount : 1 });
    next[slot] = null;
    if (slot === 'ammo') next.ammoCount = 0;
  };
  // Ammo moves the whole carried stack; the same id merges into the worn stack.
  let moveQty = 1;
  if (def.slot === 'ammo') {
    moveQty = inventory.slots.reduce((n, s) => (s?.itemId === itemId ? n + s.quantity : n), 0);
    if (state.ammo === itemId) {
      next.ammoCount = state.ammoCount;
      displaced.length = 0;
    } else take('ammo');
  } else take(def.slot);
  if (def.twoHanded) take('shield');
  if (def.slot === 'shield' && next.weapon && defs.get(next.weapon)?.twoHanded) take('weapon');
  next[def.slot] = itemId;
  if (def.slot === 'ammo') next.ammoCount += moveQty;
  const removed = removeItem(inventory, itemId, moveQty);
  if (!removed.ok) return err('notInInventory');
  let inv = removed.value;
  for (const { id, qty } of displaced) {
    const added = addItem(inv, items, id, qty);
    if (!added.ok) return err('inventoryFull');
    inv = added.value;
  }
  return ok({ state: next, inventory: inv });
}

export function unequip(
  state: EquipmentState,
  inventory: InventoryState,
  slot: EquipmentSlot,
  items: ItemRegistry,
): Result<EquipResult, UnequipError> {
  const id = state[slot];
  if (!id) return err('emptySlot');
  const qty = slot === 'ammo' ? state.ammoCount : 1;
  const added = addItem(inventory, items, id, qty);
  if (!added.ok) return err('inventoryFull');
  const next = { ...state, [slot]: null };
  if (slot === 'ammo') next.ammoCount = 0;
  return ok({ state: next, inventory: added.value });
}

/** Sum of every worn item's bonuses. The only thing combat reads. */
export function totalBonuses(state: EquipmentState, defs: EquipmentTable): CombatBonuses {
  let attack = 0;
  let defence = 0;
  let meleeStrength = 0;
  for (const slot of EQUIPMENT_SLOTS) {
    const b = state[slot] ? defs.get(state[slot] as string)?.bonuses : undefined;
    if (!b) continue;
    attack += b.attack;
    defence += b.defence;
    meleeStrength += b.meleeStrength;
  }
  return { attack, defence, meleeStrength };
}

export function weaponSpeed(state: EquipmentState, defs: EquipmentTable): number {
  const id = state.weapon;
  return (id ? defs.get(id)?.attackSpeedTicks : undefined) ?? UNARMED_SPEED_TICKS;
}
