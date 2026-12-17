/** OSRS: 1 HP every 60 s = 100 ticks of 600 ms. */
export const HP_REGEN_INTERVAL_TICKS = 100;

/** Highest HP above max that a save may contain (temporary boosts). */
export const HP_BOOST_CAP = 20;

/** Unarmed attack speed in ticks (weapons bring their own via the profile). */
export const FISTS_ATTACK_SPEED_TICKS = 4;

/** Both sides add this to their level before a roll (OSRS: +8 with no style bonus). */
export const EFFECTIVE_LEVEL_BONUS = 8;

/** Gear bonuses are offset by this in every roll (OSRS: bonus + 64). */
export const BONUS_OFFSET = 64;

/**
 * XP rule (no combat styles yet): every damage point pays 4 Strength XP and 4/3 Hitpoints XP.
 * Rounded to 2 decimals so totals stay readable.
 */
export const XP_PER_DAMAGE = { strength: 4, hitpoints: 4 / 3 } as const;
