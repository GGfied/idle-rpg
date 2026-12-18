/**
 * A temporary combat effect (a prayer, later potions) as data. `combat` applies the combined
 * result; providers such as `prayer` only supply these. Multipliers are 1 = no change.
 */
export interface CombatModifier {
  /** Unique id, e.g. 'prayer:steel_skin'. */
  readonly id: string;
  /** Multiplies the attack level before the +8 effective bonus (accuracy). */
  readonly attackMult?: number;
  /** Multiplies the strength level before the +8 effective bonus (max hit). */
  readonly strengthMult?: number;
  /** Multiplies the defence level before the +8 effective bonus. */
  readonly defenceMult?: number;
  /** HP regen interval in ticks; replaces the default when set (rapid heal). */
  readonly hpRegenEveryTicks?: number;
  /** Items kept on death (protect item); ignored until death drops exist. */
  readonly protectItems?: number;
}

/** The merged effect of every active modifier; always fully populated. */
export interface CombinedModifiers {
  readonly attackMult: number;
  readonly strengthMult: number;
  readonly defenceMult: number;
  /** undefined = use the default regen interval. */
  readonly hpRegenEveryTicks: number | undefined;
  readonly protectItems: number;
}

/**
 * Same-stat boosts do not stack: the highest multiplier wins (min 1), the shortest regen
 * interval wins, the largest protectItems wins.
 */
export function combineModifiers(mods: readonly CombatModifier[]): CombinedModifiers {
  let attackMult = 1;
  let strengthMult = 1;
  let defenceMult = 1;
  let hpRegenEveryTicks: number | undefined;
  let protectItems = 0;
  for (const m of mods) {
    attackMult = Math.max(attackMult, m.attackMult ?? 1);
    strengthMult = Math.max(strengthMult, m.strengthMult ?? 1);
    defenceMult = Math.max(defenceMult, m.defenceMult ?? 1);
    if (m.hpRegenEveryTicks !== undefined) {
      hpRegenEveryTicks =
        hpRegenEveryTicks === undefined
          ? m.hpRegenEveryTicks
          : Math.min(hpRegenEveryTicks, m.hpRegenEveryTicks);
    }
    protectItems = Math.max(protectItems, m.protectItems ?? 0);
  }
  return { attackMult, strengthMult, defenceMult, hpRegenEveryTicks, protectItems };
}
