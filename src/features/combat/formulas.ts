import type { CombatBonuses, CombatProfile, CombatSkills, Rng } from '@core/contracts';
import { BONUS_OFFSET, EFFECTIVE_LEVEL_BONUS, FISTS_ATTACK_SPEED_TICKS } from './data';

const roll = (level: number, bonus: number): number =>
  (level + EFFECTIVE_LEVEL_BONUS) * (bonus + BONUS_OFFSET);

/** Attacker's accuracy roll: (attack + 8) * (attack bonus + 64). */
export const attackRoll = (levels: CombatSkills, bonuses: CombatBonuses): number =>
  roll(levels.attack, bonuses.attack);

/** Defender's roll: (defence + 8) * (defence bonus + 64). */
export const defenceRoll = (levels: CombatSkills, bonuses: CombatBonuses): number =>
  roll(levels.defence, bonuses.defence);

/** OSRS hit chance from the two rolls, always in [0, 1). */
export function hitChance(att: number, def: number): number {
  if (att <= 0) return 0;
  if (att > def) return 1 - (def + 2) / (2 * (att + 1));
  return att / (2 * (def + 1));
}

/** floor(0.5 + (strength + 8) * (strength bonus + 64) / 640). */
export const maxHit = (levels: CombatSkills, bonuses: CombatBonuses): number =>
  Math.floor(0.5 + roll(levels.strength, bonuses.meleeStrength) / 640);

/** Hit chance of attacker profile vs defender profile. */
export const hitChanceBetween = (attacker: CombatProfile, defender: CombatProfile): number =>
  hitChance(
    attackRoll(attacker.levels, attacker.bonuses),
    defenceRoll(defender.levels, defender.bonuses),
  );

/** One swing: damage 0 on a miss, else uniform 0..max (a hit can still roll 0 damage). Two rng calls on a hit, one on a miss. */
export function rollSwing(
  rng: Rng,
  attacker: CombatProfile,
  defender: CombatProfile,
): { hit: boolean; damage: number } {
  if (!rng.chance(hitChanceBetween(attacker, defender))) return { hit: false, damage: 0 };
  return { hit: true, damage: rng.int(0, maxHit(attacker.levels, attacker.bonuses)) };
}

/** The player's profile from skill levels, gear bonuses and the weapon's speed (fists by default). */
export const playerProfile = (
  levels: CombatSkills,
  bonuses: CombatBonuses,
  attackSpeedTicks: number = FISTS_ATTACK_SPEED_TICKS,
): CombatProfile => ({ levels, bonuses, attackSpeedTicks, maxHp: levels.hitpoints });
