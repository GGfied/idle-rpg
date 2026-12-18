import type { CombatBonuses, Requirement } from '@core/contracts';

export const EQUIPMENT_SLOTS = [
  'weapon',
  'shield',
  'head',
  'body',
  'legs',
  'hands',
  'feet',
  'neck',
  'ring',
  'cape',
  'ammo',
] as const;
export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number];

/**
 * What is worn: one item id (or null) per slot. Plain JSON. Ammo is the only stack:
 * `ammoCount` is its quantity (0 when the ammo slot is empty); every other slot is 1 item.
 */
export type EquipmentState = Record<EquipmentSlot, string | null> & { ammoCount: number };

/** Combat gear data, keyed by item id in an EquipmentTable. Never a field on ItemDef. */
export interface EquippableDef {
  readonly itemId: string;
  readonly slot: EquipmentSlot;
  readonly twoHanded?: boolean;
  /** Checked with the core requirement evaluator (usually skillLevel attack/defence). */
  readonly requirements: readonly Requirement[];
  readonly bonuses: CombatBonuses;
  /** Weapons only: ticks between attacks. */
  readonly attackSpeedTicks?: number;
}

export type EquipmentTable = ReadonlyMap<string, EquippableDef>;

export type EquipError = 'notEquippable' | 'requirementNotMet' | 'inventoryFull' | 'notInInventory';
export type UnequipError = 'emptySlot' | 'inventoryFull';

/** Attack speed with no weapon. */
export const UNARMED_SPEED_TICKS = 4;
export const EQUIPMENT_SAVE_KEY = 'equipment';
