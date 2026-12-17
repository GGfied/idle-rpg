import type { PrayerDef } from './types';

/** Prayer content. Empty for now: prayers and altars are a later task. */
export const PRAYERS: readonly PrayerDef[] = [];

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
