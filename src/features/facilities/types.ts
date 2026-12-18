import type { GameEvent, Requirement, Tile } from '@core/contracts';

/** What choosing an option asks the integrator to do. Ids are plain strings owned by other modules. */
export type FacilityIntent =
  | { type: 'openPanel'; panel: string }
  | { type: 'startRecipe'; recipeGroup: string }
  /** App routes this to prayer's rechargeAtAltar. `facilityId` is the facility kind. */
  | { type: 'prayAtAltar'; facilityId: string }
  /** App moves the player through the gate. `facilityId` is the facility kind. */
  | { type: 'passGate'; facilityId: string }
  /** App opens the travel list (see TRAVEL_DESTINATIONS) and charges TRAVEL_FEE. `facilityId` is the kind. */
  | { type: 'openTravel'; facilityId: string };

/** Where the player may stand to use a facility. `adjacent4` = any walkable 4-adjacent tile. */
export type ReachRule = 'adjacent4';

export interface FacilityOption {
  id: string;
  label: string;
  intent: FacilityIntent;
  /** Locked options stay listed; the integrator shows why and blocks the intent. */
  requires?: Requirement[];
}

export interface FacilityDef {
  kind: string;
  name: string;
  examine: string;
  reach: ReachRule;
  options: FacilityOption[];
}

export type FacilityError = 'unknownFacility' | 'unknownOption';

/** A lightable log type: how long the fire it makes burns. Ids are owned by woodcutting. */
export interface LightableLogDef {
  burnTicks: number;
}

/** A transient fire on the ground. Not saved. */
export interface FireState {
  id: string;
  tile: Tile;
  logsId: string;
  /** The fire is gone once `nowTick >= expiresAtTick`. */
  expiresAtTick: number;
}

export type LightError = 'noTinderbox' | 'notLightable' | 'tileOccupied';

export interface LightInput {
  tile: Tile;
  logsId: string;
  hasTinderbox: boolean;
  /** True when the world grid blocks this tile. */
  tileBlocked: boolean;
  nowTick: number;
  nextId: string;
}

export interface LightOutcome {
  fires: FireState[];
  fire: FireState;
  /** The integrator removes this from the inventory. */
  consumed: { itemId: string; quantity: number };
}

export type FireEvent = GameEvent & {
  type: 'fireBurnedOut';
  fireId: string;
  tile: Tile;
  logsId: string;
};

export interface FireMessages {
  lighting: string;
  lit: string;
  burnedOut: string;
  errors: Record<LightError, string>;
}

/** A ground item to spawn where a fire burned out. */
export interface FireDrop {
  itemId: string;
  quantity: number;
  tile: Tile;
}

export interface AltarMessages {
  recharged: string;
  alreadyFull: string;
}

/** A cart destination, keyed in data by the cart stop's instance id. */
export interface TravelDestination {
  name: string;
  /** Extra requirements to travel here, on top of the option's own. */
  requires: Requirement[];
}

/** Result of trying an option against the player's requirements. */
export type UseOutcome =
  { kind: 'intent'; intent: FacilityIntent } | { kind: 'blocked'; reason: string };
