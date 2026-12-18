import type { CombatModifier, GameEvent } from '@core/contracts';
import type { InventoryState } from '@core/inventory';

/** Current prayer points. Max is the Prayer level and is passed in by the caller. */
export interface PrayerPointsState {
  current: number;
}

export interface PrayerChangedEvent extends GameEvent {
  type: 'prayerChanged';
  current: number;
  max: number;
}

export interface PrayersDepletedEvent extends GameEvent {
  type: 'prayersDepleted';
}

export interface PrayerRechargedEvent extends GameEvent {
  type: 'prayerRecharged';
  current: number;
}

export type PrayerEvent = PrayerChangedEvent | PrayersDepletedEvent | PrayerRechargedEvent;

/**
 * Runtime prayer state kept beside `PrayerPointsState` (the only persisted part).
 * Not saved: active prayers reset to none on load.
 */
export interface ActivePrayersState {
  /** Active prayer ids, in activation order. */
  active: readonly string[];
  /** Fractional drain carried between ticks (0 <= drainAcc < 1). */
  drainAcc: number;
}

export type ToggleError = 'unknown' | 'locked' | 'noPoints';

/** Why a toggle failed; `text` is the requirement text for 'locked'. */
export interface ToggleFailure {
  error: ToggleError;
  text: string;
}

export interface PrayerContext {
  /** Current Prayer level. */
  level: number;
}

/** A prayer, as data. Entries go in `PRAYERS`, never in branches. */
export interface PrayerDef {
  id: string;
  name: string;
  description: string;
  /** Prayer level required. */
  level: number;
  /** Prayer points drained per tick while active (fractional). */
  drainPerTick: number;
  /** Conflict group: activating one switches off the others in the group. */
  group: string;
  /** Icon key for the HUD. */
  icon: string;
  /** Combat effect handed to `combat` through the registry. */
  effect: CombatModifier;
}

/** Serialized save slice. */
export interface PrayerPointsSave {
  current: number;
}

/** Bury cooldown: the first tick a bone may be buried again. */
export interface BuryState {
  readyTick: number;
}

export type BuryError = 'notBones' | 'missing' | 'tooSoon';

export interface BonesBuriedEvent extends GameEvent {
  type: 'bonesBuried';
  itemId: string;
  xp: number;
}

/** Same shape as core/skills `xpGranted`, so the app's shared XP path applies it. */
export interface PrayerXpEvent extends GameEvent {
  type: 'xpGranted';
  skill: 'prayer';
  amount: number;
  source: string;
}

export interface BuryResult {
  inventory: InventoryState;
  bury: BuryState;
  events: (BonesBuriedEvent | PrayerXpEvent)[];
}
