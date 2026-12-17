import type { GameEvent } from '@core/contracts';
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

export type PrayerEvent = PrayerChangedEvent;

/**
 * A prayer, as data. Later this gains an `effect` implementing core/contracts `CombatModifier`
 * (not in contracts yet) and a conflict group; entries go in `PRAYERS`, never in branches.
 */
export interface PrayerDef {
  id: string;
  level: number;
  /** Prayer points drained per tick while active. */
  drainPerTick: number;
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
