import { defineItems } from '@core/items';
import type { Requirement } from '@core/contracts';
import type { SmithingRecipe } from './types';

export const SKILL = 'smithing';
export const HAMMER_KIND = 'hammer';
export const TICKS_PER_SMELT = 4;
export const TICKS_PER_SMITH = 5;
export const SMELT_FAIL_MESSAGE = 'The ore is too impure and you fail to refine it.';

export const SMITHING_ITEMS = defineItems([
  {
    id: 'bronze_bar',
    name: 'Bronze bar',
    examine: 'Copper and tin, alloyed.',
    value: 8,
    stackable: false,
    icon: 'bronze_bar',
  },
  {
    id: 'iron_bar',
    name: 'Iron bar',
    examine: 'A dull grey bar of refined iron.',
    value: 28,
    stackable: false,
    icon: 'iron_bar',
  },
  {
    id: 'steel_bar',
    name: 'Steel bar',
    examine: 'Iron hardened with coal.',
    value: 100,
    stackable: false,
    icon: 'steel_bar',
  },
]);

const smelt = (
  tier: string,
  inputs: SmithingRecipe['inputs'],
  levelRequired: number,
  xp: number,
  extra: Partial<SmithingRecipe> = {},
): SmithingRecipe => ({
  id: `smelt_${tier}_bar`,
  facility: 'furnace',
  inputs,
  outputId: `${tier}_bar`,
  outputQuantity: 1,
  levelRequired,
  xp,
  ticksPerAction: TICKS_PER_SMELT,
  message: `You smelt a ${tier} bar.`,
  ...extra,
});

/** Iron: 50% at level 15 rising ~1% per level (about 80% at 45); out of 256 at levels 1 and 99. */
export const SMELTING_RECIPES: readonly SmithingRecipe[] = [
  smelt(
    'bronze',
    [
      { itemId: 'copper_ore', quantity: 1 },
      { itemId: 'tin_ore', quantity: 1 },
    ],
    1,
    6.2,
  ),
  smelt('iron', [{ itemId: 'iron_ore', quantity: 1 }], 15, 12.5, {
    successLow: 91,
    successHigh: 342,
    failMessage: SMELT_FAIL_MESSAGE,
  }),
  smelt(
    'steel',
    [
      { itemId: 'iron_ore', quantity: 1 },
      { itemId: 'coal', quantity: 2 },
    ],
    30,
    17.5,
  ),
];

export const TIERS = [
  { id: 'bronze', base: 1, xpPerBar: 12.5 },
  { id: 'iron', base: 15, xpPerBar: 25 },
  { id: 'steel', base: 30, xpPerBar: 37.5 },
] as const;

/** Per piece: bars needed and level offset above the tier base. */
export const PIECES = [
  { kind: 'dagger', bars: 1, offset: 0 },
  { kind: 'mace', bars: 1, offset: 2 },
  { kind: 'helm', bars: 1, offset: 3 },
  { kind: 'sword', bars: 1, offset: 4 },
  { kind: 'battleaxe', bars: 3, offset: 10 },
  { kind: 'kiteshield', bars: 3, offset: 12 },
  { kind: 'platelegs', bars: 3, offset: 16 },
  { kind: 'platebody', bars: 5, offset: 18 },
] as const;

export const SMITHING_RECIPES: readonly SmithingRecipe[] = TIERS.flatMap((t) =>
  PIECES.map((p): SmithingRecipe => ({
    id: `smith_${t.id}_${p.kind}`,
    facility: 'anvil',
    inputs: [{ itemId: `${t.id}_bar`, quantity: p.bars }],
    outputId: `${t.id}_${p.kind}`,
    outputQuantity: 1,
    levelRequired: Math.min(99, t.base + p.offset),
    xp: p.bars * t.xpPerBar,
    toolKind: HAMMER_KIND,
    ticksPerAction: TICKS_PER_SMITH,
    message: `You hammer the ${t.id} bars into a ${p.kind}.`,
  })),
);

export const ALL_RECIPES: readonly SmithingRecipe[] = [...SMELTING_RECIPES, ...SMITHING_RECIPES];

/** The level gate as a core Requirement (feeds evaluateRequirement). */
export const levelRequirement = (r: SmithingRecipe): Requirement => ({
  type: 'skillLevel',
  skill: SKILL,
  level: r.levelRequired,
});

export const STOP_MESSAGES = {
  unknownRecipe: "You can't make that.",
  levelTooLow: 'You are not skilled enough to make this.',
  missingMaterials: 'You have run out of materials.',
  missingTool: 'You need a hammer to smith.',
  wrongFacility: "You can't make that here.",
  facilityGone: 'The forge is no longer there.',
  cancelled: '',
  done: '',
} as const;
