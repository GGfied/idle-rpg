import { COMBAT_GEAR } from '@core/equipment';
import type { ShopDef, ShopTable } from './shopTypes';

const METAL_KINDS = [
  'dagger',
  'sword',
  'mace',
  'battleaxe',
  'helm',
  'platebody',
  'platelegs',
  'kiteshield',
] as const;
const LEATHER_KINDS = ['hood', 'body', 'chaps', 'gloves', 'boots'] as const;

const metal = (tier: string, qty: number) =>
  METAL_KINDS.map((k) => ({ itemId: `${tier}_${k}`, baseQty: qty }));

/** Buys back any weapon or armour (every COMBAT_GEAR item), nothing else. */
const gearIds = [...COMBAT_GEAR.keys()];
/** Smithing bars (ids owned by features/skills/smithing; strings only, cross-feature ids are covered by app tests). */
const BAR_IDS = ['bronze_bar', 'iron_bar', 'steel_bar'] as const;

export const SHOP_DEFS: readonly ShopDef[] = [
  {
    id: 'village_arms',
    name: 'Willowbrook Arms',
    stock: [
      ...metal('bronze', 5),
      ...metal('iron', 3),
      ...LEATHER_KINDS.map((k) => ({ itemId: `leather_${k}`, baseQty: 5 })),
      { itemId: 'hammer', baseQty: 5 },
    ],
    buysOnly: [...gearIds, ...BAR_IDS],
    sellMultiplier: 1.0,
    buyBackMultiplier: 0.4,
  },
];

export const SHOPS: ShopTable = new Map(SHOP_DEFS.map((d) => [d.id, d]));
