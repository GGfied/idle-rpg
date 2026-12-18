import { defineItems } from '@core/items';
import type {
  AltarMessages,
  FacilityDef,
  FireMessages,
  LightableLogDef,
  TravelDestination,
} from './types';

export const FACILITIES: FacilityDef[] = [
  {
    kind: 'bank_booth',
    name: 'Bank booth',
    examine: 'A sturdy booth where the banker keeps your belongings safe.',
    reach: 'adjacent4',
    options: [{ id: 'bank', label: 'Bank', intent: { type: 'openPanel', panel: 'bankPanel' } }],
  },
  {
    kind: 'bank_chest',
    name: 'Bank chest',
    examine: 'An iron-bound chest that stores your items.',
    reach: 'adjacent4',
    options: [{ id: 'use', label: 'Use', intent: { type: 'openPanel', panel: 'bankPanel' } }],
  },
  {
    kind: 'deposit_chest',
    name: 'Deposit chest',
    examine: 'A slotted chest that accepts deposits. Nothing comes back out.',
    reach: 'adjacent4',
    options: [
      { id: 'deposit', label: 'Deposit', intent: { type: 'openPanel', panel: 'depositPanel' } },
    ],
  },
  {
    kind: 'fire',
    name: 'Fire',
    examine: 'A crackling fire. It will burn out in time.',
    reach: 'adjacent4',
    options: [
      { id: 'cook', label: 'Cook', intent: { type: 'startRecipe', recipeGroup: 'cooking' } },
    ],
  },
  {
    kind: 'furnace',
    name: 'Furnace',
    examine: 'A roaring stone furnace, hot enough to melt ore into bars.',
    reach: 'adjacent4',
    options: [
      { id: 'smelt', label: 'Smelt', intent: { type: 'startRecipe', recipeGroup: 'furnace' } },
    ],
  },
  {
    kind: 'anvil',
    name: 'Anvil',
    examine: 'A heavy iron anvil, dented by years of hammering.',
    reach: 'adjacent4',
    options: [
      { id: 'smith', label: 'Smith', intent: { type: 'startRecipe', recipeGroup: 'anvil' } },
    ],
  },
  {
    kind: 'altar',
    name: 'Village shrine altar',
    examine: 'A worn stone altar. Pilgrims kneel here to restore their prayer.',
    reach: 'adjacent4',
    options: [
      {
        id: 'pray_at',
        label: 'Pray-at',
        intent: { type: 'prayAtAltar', facilityId: 'altar' },
      },
    ],
  },
  {
    kind: 'qp_gate',
    name: 'Old Grove gate',
    examine: 'A weathered gate. The keeper only lets experienced adventurers through.',
    reach: 'adjacent4',
    options: [
      {
        id: 'open',
        label: 'Open',
        intent: { type: 'passGate', facilityId: 'qp_gate' },
        requires: [{ type: 'questPoints', points: 10 }],
      },
    ],
  },
  {
    kind: 'cart_stop',
    name: 'Cart stop',
    examine: 'A wooden stop where a cart driver carries travellers between towns.',
    reach: 'adjacent4',
    options: [
      {
        id: 'travel',
        label: 'Travel',
        intent: { type: 'openTravel', facilityId: 'cart_stop' },
        requires: [{ type: 'questPoints', points: 12 }],
      },
    ],
  },
];

/** Coins (wallet) charged per cart trip. */
export const TRAVEL_FEE = 20;

/** Cart destinations keyed by cart stop instance id. */
export const TRAVEL_DESTINATIONS: Readonly<Record<string, TravelDestination>> = {
  cart_willowbrook: { name: 'Willowbrook', requires: [] },
  cart_quarry: { name: 'Quarry', requires: [] },
  cart_old_grove: { name: 'Old Grove', requires: [{ type: 'questPoints', points: 10 }] },
};

export const ALTAR_MESSAGES: AltarMessages = {
  recharged: 'You recharge your prayer points at the altar.',
  alreadyFull: 'You already have full prayer points.',
};

export const FACILITY_ITEMS = defineItems([
  {
    id: 'tinderbox',
    name: 'Tinderbox',
    examine: 'A small box with flint and steel. Good for lighting logs.',
    value: 1,
    stackable: false,
    icon: 'tinderbox',
  },
  {
    id: 'ashes',
    name: 'Ashes',
    examine: 'A pile of cold ash left by a burnt-out fire.',
    value: 0,
    stackable: true,
    icon: 'ashes',
  },
]);

/** Left on the ground where a fire burns out. */
export const ASHES_ID = 'ashes';

export const TINDERBOX_ID = 'tinderbox';

/** Ticks the player spends lighting (no success roll: firemaking is not a skill). */
export const LIGHT_TICKS = 3;

/** Lightable log ids (owned by woodcutting) and how long their fire burns (600 ms ticks). */
export const LIGHTABLE_LOGS: Readonly<Record<string, LightableLogDef>> = {
  logs: { burnTicks: 100 },
  oak_logs: { burnTicks: 150 },
};

/** Tile offsets (dx, dy) the player steps to off the fire tile, tried in order: west, east, south, north. */
export const STEP_ASIDE: readonly { dx: number; dy: number }[] = [
  { dx: -1, dy: 0 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export const FIRE_MESSAGES: FireMessages = {
  lighting: 'You attempt to light the logs.',
  lit: 'The fire catches and the logs begin to burn.',
  burnedOut: 'The fire burns out.',
  errors: {
    noTinderbox: 'You need a tinderbox to light a fire.',
    notLightable: "You can't light those.",
    tileOccupied: "You can't light a fire here.",
  },
};
