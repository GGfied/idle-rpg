import type { Point, Rng } from './types';

/** The four combat levels a hit roll needs. */
export interface CombatSkills {
  readonly attack: number;
  readonly strength: number;
  readonly defence: number;
  readonly hitpoints: number;
}

/** Melee gear bonuses (core/equipment owns summing them). Melee only; unarmed = all zero. */
export interface CombatBonuses {
  readonly attack: number;
  readonly defence: number;
  readonly meleeStrength: number;
}

/** What a monster def exposes and what the player's gear and levels are derived into. */
export interface CombatProfile {
  readonly levels: CombatSkills;
  readonly bonuses: CombatBonuses;
  /** Ticks between attacks (600 ms each). */
  readonly attackSpeedTicks: number;
  readonly maxHp: number;
}

/** Who is fighting. Monsters are referenced by instance id (string), never by import. */
export type CombatantRef =
  { readonly kind: 'player' } | { readonly kind: 'monster'; readonly id: string };

/**
 * What `combat` calls to read and write a monster without importing `monsters`.
 * `monsters` implements it; `app/registry.ts` hands it to combat.
 */
export interface TargetSource {
  /** Undefined if the id is unknown or gone. */
  getProfile(id: string): CombatProfile | undefined;
  getHp(id: string): number | undefined;
  /** Reduce HP by n (>= 0). `dead` is true when this hit took it to 0. */
  applyDamage(id: string, n: number): { dead: boolean };
  positionOf(id: string): Point | undefined;
  /** False for dead, despawned or non-combat monsters. */
  isAttackable(id: string): boolean;
}

/** Where the player reappears after dying. */
export type RespawnPoint = Point;

/** A resolved drop: an item stack, or coins that go to the wallet (never an item). */
export type DropResult =
  { readonly itemId: string; readonly quantity: number } | { readonly coins: number };

/** Table value. `quantity` and `coins` are a fixed number or an inclusive [min, max]. */
export type DropValue =
  | { readonly itemId: string; readonly quantity: number | readonly [number, number] }
  | { readonly coins: readonly [number, number] }
  | { readonly nothing: true };

/** One weighted drop line; same shape as WeightedEntry so `rollTable(rng, table)` takes a DropTable. */
export interface DropTableEntry {
  readonly weight: number;
  readonly value: DropValue;
}
export type DropTable = readonly DropTableEntry[];

/**
 * Turn a rolled DropValue into a concrete result (one rng call for ranges), or null for `nothing`.
 * Usage: `resolveDrop(rng, rollTable(rng, table))`.
 */
export function resolveDrop(rng: Rng, value: DropValue): DropResult | null {
  if ('nothing' in value) return null;
  if ('coins' in value) return { coins: rng.int(value.coins[0], value.coins[1]) };
  const q = value.quantity;
  const quantity = typeof q === 'number' ? q : rng.int(q[0], q[1]);
  return { itemId: value.itemId, quantity };
}
