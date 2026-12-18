import type { PrayerDef } from './types';

/**
 * Prayer content, lowest level first. Drain is points per 600 ms tick (points = Prayer level):
 * 0.05 = one point per 12 s, 0.1 = one per 6 s. Same-group prayers cannot be active together.
 */
export const PRAYERS: readonly PrayerDef[] = [
  {
    id: 'stone_ward',
    name: 'Stone Ward',
    description: 'Defence +5%.',
    level: 1,
    drainPerTick: 1 / 60,
    group: 'defence',
    icon: 'prayer_stone_ward',
    effect: { id: 'prayer:stone_ward', defenceMult: 1.05 },
  },
  {
    id: 'oak_arm',
    name: 'Oak Arm',
    description: 'Strength +5%.',
    level: 4,
    drainPerTick: 1 / 60,
    group: 'strength',
    icon: 'prayer_oak_arm',
    effect: { id: 'prayer:oak_arm', strengthMult: 1.05 },
  },
  {
    id: 'keen_edge',
    name: 'Keen Edge',
    description: 'Attack +5%.',
    level: 7,
    drainPerTick: 1 / 60,
    group: 'attack',
    icon: 'prayer_keen_edge',
    effect: { id: 'prayer:keen_edge', attackMult: 1.05 },
  },
  {
    id: 'iron_ward',
    name: 'Iron Ward',
    description: 'Defence +10%.',
    level: 10,
    drainPerTick: 0.1,
    group: 'defence',
    icon: 'prayer_iron_ward',
    effect: { id: 'prayer:iron_ward', defenceMult: 1.1 },
  },
  {
    id: 'ironbark_arm',
    name: 'Ironbark Arm',
    description: 'Strength +10%.',
    level: 13,
    drainPerTick: 0.1,
    group: 'strength',
    icon: 'prayer_ironbark_arm',
    effect: { id: 'prayer:ironbark_arm', strengthMult: 1.1 },
  },
  {
    id: 'razor_edge',
    name: 'Razor Edge',
    description: 'Attack +10%.',
    level: 16,
    drainPerTick: 0.1,
    group: 'attack',
    icon: 'prayer_razor_edge',
    effect: { id: 'prayer:razor_edge', attackMult: 1.1 },
  },
  {
    id: 'quick_mend',
    name: 'Quick Mend',
    description: 'Hitpoints regenerate twice as fast.',
    level: 22,
    drainPerTick: 1 / 30,
    group: 'regen',
    icon: 'prayer_quick_mend',
    effect: { id: 'prayer:quick_mend', hpRegenEveryTicks: 50 },
  },
  {
    id: 'keepsake',
    name: 'Keepsake',
    description: 'Keep one extra item on death.',
    level: 25,
    drainPerTick: 1 / 30,
    group: 'protect',
    icon: 'prayer_keepsake',
    effect: { id: 'prayer:keepsake', protectItems: 1 },
  },
];

/** Prayer XP per bone, by item id. The bone items themselves are defined by `monsters`. */
export const BONE_XP: Readonly<Record<string, number>> = {
  bones: 4.5,
  wolf_bones: 9,
  big_bones: 15,
};

/** Ticks between two buries (one bury per 2 ticks). */
export const BURY_DELAY_TICKS = 2;

/** The item option label the HUD shows on bone items. */
export const BURY_OPTION = 'Bury';
