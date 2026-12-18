import { combineModifiers } from '@core/contracts';
import type {
  CombatBonuses,
  CombatProfile,
  CombatSkills,
  CombinedModifiers,
  Rng,
} from '@core/contracts';
import { BONUS_OFFSET, EFFECTIVE_LEVEL_BONUS, FISTS_ATTACK_SPEED_TICKS } from './data';

/** (floor(level * mult) + 8) * (bonus + 64): the modifier multiplies the level before the +8 (OSRS order). */
const roll = (level: number, bonus: number, mult = 1): number =>
  (Math.floor(level * mult) + EFFECTIVE_LEVEL_BONUS) * (bonus + BONUS_OFFSET);

/** No modifiers: every multiplier 1. */
const NO_MODS: CombinedModifiers = combineModifiers([]);

/** Attacker's accuracy roll: (attack + 8) * (attack bonus + 64). */
export const attackRoll = (levels: CombatSkills, bonuses: CombatBonuses, mult = 1): number =>
  roll(levels.attack, bonuses.attack, mult);

/** Defender's roll: (defence + 8) * (defence bonus + 64). */
export const defenceRoll = (levels: CombatSkills, bonuses: CombatBonuses, mult = 1): number =>
  roll(levels.defence, bonuses.defence, mult);

/** OSRS hit chance from the two rolls, always in [0, 1). */
export function hitChance(att: number, def: number): number {
  if (att <= 0) return 0;
  if (att > def) return 1 - (def + 2) / (2 * (att + 1));
  return att / (2 * (def + 1));
}

/** floor(0.5 + (strength + 8) * (strength bonus + 64) / 640). */
export const maxHit = (levels: CombatSkills, bonuses: CombatBonuses, mult = 1): number =>
  Math.floor(0.5 + roll(levels.strength, bonuses.meleeStrength, mult) / 640);

/** Hit chance of attacker profile vs defender profile. */
export const hitChanceBetween = (
  attacker: CombatProfile,
  defender: CombatProfile,
  attackerMods: CombinedModifiers = NO_MODS,
  defenderMods: CombinedModifiers = NO_MODS,
): number =>
  hitChance(
    attackRoll(attacker.levels, attacker.bonuses, attackerMods.attackMult),
    defenceRoll(defender.levels, defender.bonuses, defenderMods.defenceMult),
  );

/** One swing (modifiers belong to the player's side only; monsters pass none): damage 0 on a miss, else uniform 0..max (a hit can still roll 0 damage). Two rng calls on a hit, one on a miss. */
export function rollSwing(
  rng: Rng,
  attacker: CombatProfile,
  defender: CombatProfile,
  attackerMods: CombinedModifiers = NO_MODS,
  defenderMods: CombinedModifiers = NO_MODS,
): { hit: boolean; damage: number } {
  if (!rng.chance(hitChanceBetween(attacker, defender, attackerMods, defenderMods)))
    return { hit: false, damage: 0 };
  return {
    hit: true,
    damage: rng.int(0, maxHit(attacker.levels, attacker.bonuses, attackerMods.strengthMult)),
  };
}

/** The player's profile from skill levels, gear bonuses and the weapon's speed (fists by default). */
export const playerProfile = (
  levels: CombatSkills,
  bonuses: CombatBonuses,
  attackSpeedTicks: number = FISTS_ATTACK_SPEED_TICKS,
): CombatProfile => ({ levels, bonuses, attackSpeedTicks, maxHp: levels.hitpoints });
