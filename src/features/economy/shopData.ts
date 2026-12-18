import { COMBAT_GEAR } from '@core/equipment';
import type { Requirement } from '@core/contracts';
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

const ARMS_IRON_REQ: Requirement = { type: 'questPoints', points: 4 };
const ROUTED_REQ: Requirement = { type: 'flag', flag: 'story_goblins_routed' };
const ROUTED_TEXT = 'Requires completing Raiders at the Farm';
const GUILD_REQ: Requirement = { type: 'questPoints', points: 8 };

export const SHOP_DEFS: readonly ShopDef[] = [
  {
    id: 'village_arms',
    name: 'Willowbrook Arms',
    stock: [
      ...metal('bronze', 5),
      ...LEATHER_KINDS.map((k) => ({ itemId: `leather_${k}`, baseQty: 5 })),
      { itemId: 'hammer', baseQty: 5 },
      ...metal('iron', 3).map((l) => ({ ...l, requires: ARMS_IRON_REQ })),
      ...[
        { itemId: 'iron_axe', baseQty: 2 },
        { itemId: 'iron_pickaxe', baseQty: 2 },
        { itemId: 'trout', baseQty: 10 },
        { itemId: 'cooked_beef', baseQty: 10 },
      ].map((l) => ({ ...l, requires: ROUTED_REQ, requiresLabel: ROUTED_TEXT })),
    ],
    buysOnly: [...gearIds, ...BAR_IDS],
    sellMultiplier: 1.0,
    buyBackMultiplier: 0.4,
  },
  {
    id: 'guild_supplies',
    name: 'Willowbrook Guild Supplies',
    requires: GUILD_REQ,
    stock: [
      ...metal('steel', 2),
      { itemId: 'steel_pickaxe', baseQty: 2 },
      { itemId: 'iron_axe', baseQty: 2 },
      { itemId: 'iron_pickaxe', baseQty: 2 },
      { itemId: 'steel_bar', baseQty: 10 },
      { itemId: 'trout', baseQty: 10 },
      { itemId: 'mackerel', baseQty: 10 },
      { itemId: 'cooked_beef', baseQty: 10 },
    ],
    buysOnly: [...gearIds, ...BAR_IDS],
    sellMultiplier: 1.0,
    buyBackMultiplier: 0.4,
  },
];

/** Quest-point milestones for the goals tracker. */
export const QP_UNLOCKS: readonly { unlockId: string; label: string; needQp: number }[] = [
  {
    unlockId: 'arms_iron_tier',
    label: 'Willowbrook Arms sells iron weapons and armour',
    needQp: 4,
  },
  { unlockId: 'bank_tab_2', label: 'A second bank tab', needQp: 6 },
  { unlockId: 'guild_supplies', label: 'Willowbrook Guild Supplies opens', needQp: 8 },
  { unlockId: 'old_grove', label: 'The Old Grove gate opens', needQp: 10 },
  { unlockId: 'cart_travel', label: 'Cart travel between stops', needQp: 12 },
  { unlockId: 'wayfarers_cape', label: "The Wayfarer's cape", needQp: 18 },
];

/** Story-flag unlocks for the goals tracker (QP_UNLOCKS is quest-point only). */
export const FLAG_UNLOCKS: readonly { unlockId: string; label: string; flag: string }[] = [
  {
    unlockId: 'shop_veteran_stock',
    label: 'Willowbrook Arms veteran stock',
    flag: 'story_goblins_routed',
  },
];

export const SHOPS: ShopTable = new Map(SHOP_DEFS.map((d) => [d.id, d]));
