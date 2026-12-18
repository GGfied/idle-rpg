import type {
  CombatantRef,
  CombatModifier,
  CombatProfile,
  DropResult,
  GameEvent,
  Point,
  Rng,
  RespawnPoint,
  TargetSource,
} from '@core/contracts';

/** The player's hitpoints. Max HP is not stored: it comes from the Hitpoints level, passed in. */
export interface PlayerHpState {
  current: number;
  /** Ticks spent below (or above) max since the last regen/decay step. Reset at max. */
  regenTicks: number;
}

export interface HpChangedEvent extends GameEvent {
  type: 'hpChanged';
  current: number;
  max: number;
}

export type CombatEvent = HpChangedEvent | CombatSwingEvent;

import type { MonsterDrops } from './drops';

/** The persisted fight: who the player attacks and the swing timers. Monster ids are instance ids. */
export interface CombatSession {
  /** Monster the player is attacking, or null when idle. */
  target: string | null;
  /** Player may swing when tick >= this. */
  playerNextAttack: number;
  /** Monsters attacking the player -> their next swing tick. */
  engaged: Record<string, number>;
}

/** Everything `tick` evolves: the session plus the player's HP (max HP is passed in ctx.player). */
export interface CombatState {
  session: CombatSession;
  hp: PlayerHpState;
}

/** Per-tick inputs the integrator builds (combat imports none of these modules). */
export interface CombatTickContext {
  tick: number;
  rng: Rng;
  player: CombatProfile;
  playerPosition: Point;
  targets: TargetSource;
  respawn: RespawnPoint;
  /**
   * True while the player follows a path they chose (walking away, or walking to something else).
   * Suppresses auto-retaliate; an explicit target (startAttack) still approaches. Default false.
   */
  playerMoving?: boolean;
  /**
   * Active player modifiers (prayers, later potions), supplied by the integrator from the registry.
   * Combined with `combineModifiers`; attack/strength apply to the player's swings, defence to
   * monster swings at the player. `protectItems` is accepted and ignored (no death item loss yet).
   * Default none.
   */
  playerModifiers?: readonly CombatModifier[];
  /** Drops for a monster instance id; absent = no loot event. */
  dropsOf?: (id: string) => MonsterDrops | undefined;
}

export type CombatSwingEvent =
  | { type: 'attackStarted'; attacker: CombatantRef; defender: CombatantRef }
  | { type: 'hitLanded'; attacker: CombatantRef; defender: CombatantRef; damage: number }
  | { type: 'missed'; attacker: CombatantRef; defender: CombatantRef }
  | { type: 'targetDied'; target: string }
  | { type: 'targetLost'; target: string }
  | { type: 'needsApproach'; target: string; position: Point }
  | { type: 'lootDropped'; target: string; position: Point; drops: DropResult[] }
  | { type: 'xpGranted'; skill: string; amount: number; source: string }
  | { type: 'playerDied' }
  | { type: 'playerRespawned'; position: RespawnPoint };
