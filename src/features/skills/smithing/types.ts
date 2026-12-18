import type { GameEvent } from '@core/contracts';

/** Facility kind a recipe is made at (facilities module owns the objects). */
export type SmithFacility = 'furnace' | 'anvil';

export interface SmithInput {
  itemId: string;
  quantity: number;
}

/** One make-X recipe: inputs -> one output. Smelting and smithing share this shape. */
export interface SmithingRecipe {
  /** Unique, snake_case: smelt_bronze_bar, smith_iron_dagger. */
  id: string;
  facility: SmithFacility;
  inputs: readonly SmithInput[];
  outputId: string;
  outputQuantity: number;
  levelRequired: number;
  /** Granted per successful make. */
  xp: number;
  /** Tool kind that must be owned (anvil recipes: 'hammer'). */
  toolKind?: string;
  /** Out of 256 at level 1 and 99 (see successChance). Absent = always succeeds. */
  successLow?: number;
  successHigh?: number;
  ticksPerAction: number;
  /** Chat line on success / on failure. */
  message: string;
  failMessage?: string;
}

export type SmithError =
  'unknownRecipe' | 'levelTooLow' | 'missingMaterials' | 'missingTool' | 'wrongFacility';

/** Facts the loop needs from other modules; the integrator implements these. */
export interface SmithingEnv {
  level(skill: string): number;
  count(itemId: string): number;
  /** Whether the player owns a usable tool of this kind (core/equipment hasTool). */
  hasTool(kind: string): boolean;
  /** Whether the furnace/anvil still exists. */
  facilityActive(objectId: string): boolean;
}

export interface SmithingSession {
  objectId: string;
  recipeId: string;
  /** Makes left; null = make all. */
  remaining: number | null;
  cooldown: number;
}

export interface SmithingState {
  session: SmithingSession | null;
}

export type SmithingStopReason = SmithError | 'facilityGone' | 'cancelled' | 'done';

export type SmithingEvent = GameEvent &
  (
    | { type: 'smithingStarted'; objectId: string; recipeId: string }
    | {
        type: 'smithingStopped';
        objectId: string;
        recipeId: string;
        reason: SmithingStopReason;
        message: string;
      }
    | { type: 'itemConsumed'; itemId: string; quantity: number }
    | { type: 'itemGathered'; skill: string; nodeId: string; itemId: string; quantity: number }
    | { type: 'barSmelted'; objectId: string; recipeId: string; barId: string; message: string }
    | { type: 'smeltFailed'; objectId: string; recipeId: string; message: string }
    | { type: 'itemSmithed'; objectId: string; recipeId: string; itemId: string; message: string }
    | { type: 'xpGranted'; skill: string; amount: number; source: string }
  );

export interface CanMakeResult {
  ok: boolean;
  /** Plain-text reasons (empty when ok), e.g. "Requires Smithing 15 (you: 3)". */
  reasons: string[];
  error?: SmithError;
}
