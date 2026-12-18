import { evaluateRequirement } from '@core/contracts';
import type { TickContext, TickResult } from '@core/contracts';
import { successChance } from '@core/skills';
import { err, ok } from '@core/utils';
import type { Result } from '@core/utils';
import { ALL_RECIPES, SKILL, STOP_MESSAGES, levelRequirement } from './data';
import type {
  CanMakeResult,
  SmithError,
  SmithFacility,
  SmithingEnv,
  SmithingEvent,
  SmithingRecipe,
  SmithingState,
  SmithingStopReason,
} from './types';

export const createSmithingState = (): SmithingState => ({ session: null });

export const getRecipe = (id: string): SmithingRecipe | undefined =>
  ALL_RECIPES.find((r) => r.id === id);

/** Recipes for one facility kind (furnace = smelting, anvil = smithing), in data order. */
export const recipesFor = (facility: SmithFacility): readonly SmithingRecipe[] =>
  ALL_RECIPES.filter((r) => r.facility === facility);

/** Chance (0..1) a make succeeds; 1 for recipes without a failure chance. */
export function successRate(r: SmithingRecipe, level: number): number {
  if (r.successLow === undefined || r.successHigh === undefined) return 1;
  return successChance(level, r.successLow, r.successHigh);
}

/** First blocker for a recipe, ignoring facility, or null. */
function blocker(r: SmithingRecipe, env: SmithingEnv): SmithError | null {
  if (env.level(SKILL) < r.levelRequired) return 'levelTooLow';
  if (r.toolKind && !env.hasTool(r.toolKind)) return 'missingTool';
  if (r.inputs.some((i) => env.count(i.itemId) < i.quantity)) return 'missingMaterials';
  return null;
}

/** Can the player make this now? Lock text comes from core's Requirement evaluator. */
export function canMake(r: SmithingRecipe, env: SmithingEnv): CanMakeResult {
  const reasons: string[] = [];
  const lvl = evaluateRequirement(levelRequirement(r), {
    skillLevel: env.level,
    itemCount: env.count,
    questDone: () => false,
    flag: () => false,
  });
  if (!lvl.met) reasons.push(lvl.text);
  if (r.toolKind && !env.hasTool(r.toolKind)) reasons.push('Requires a hammer');
  for (const i of r.inputs) {
    const have = env.count(i.itemId);
    if (have < i.quantity)
      reasons.push(`Requires ${i.quantity} ${i.itemId.replace(/_/g, ' ')} (you: ${have})`);
  }
  const error = blocker(r, env) ?? undefined;
  return { ok: reasons.length === 0, reasons, error };
}

const stopped = (
  s: { objectId: string; recipeId: string },
  reason: SmithingStopReason,
  message?: string,
): SmithingEvent => ({
  type: 'smithingStopped',
  objectId: s.objectId,
  recipeId: s.recipeId,
  reason,
  message: message ?? STOP_MESSAGES[reason],
});

/**
 * Begin making `quantity` of a recipe (null = all) at a furnace/anvil. Fails, state unchanged, on
 * unknown recipe, wrong facility kind, level, missing hammer or materials.
 */
export function startSmithing(
  objectId: string,
  facility: SmithFacility,
  recipeId: string,
  quantity: number | null,
  env: SmithingEnv,
): Result<{ state: SmithingState; events: SmithingEvent[] }, SmithError> {
  const r = getRecipe(recipeId);
  if (!r) return err('unknownRecipe');
  if (r.facility !== facility) return err('wrongFacility');
  const reason = blocker(r, env);
  if (reason) return err(reason);
  return ok({
    state: {
      session: {
        objectId,
        recipeId,
        remaining: quantity === null ? null : Math.max(1, Math.floor(quantity)),
        cooldown: r.ticksPerAction,
      },
    },
    events: [{ type: 'smithingStarted', objectId, recipeId }],
  });
}

export function stopSmithing(state: SmithingState): TickResult<SmithingState, SmithingEvent> {
  if (!state.session) return { state, events: [] };
  return { state: { session: null }, events: [stopped(state.session, 'cancelled')] };
}

/**
 * One game tick: counts down, then makes one item every `ticksPerAction` ticks until the quantity
 * is done, materials run out or something blocks. Results are events for the integrator to apply.
 */
export function tickSmithing(
  state: SmithingState,
  ctx: TickContext,
  env: SmithingEnv,
): TickResult<SmithingState, SmithingEvent> {
  const s = state.session;
  if (!s) return { state, events: [] };
  const r = getRecipe(s.recipeId);
  const stop = (reason: SmithingStopReason): TickResult<SmithingState, SmithingEvent> => ({
    state: { session: null },
    events: [stopped(s, reason)],
  });
  if (!env.facilityActive(s.objectId)) return stop('facilityGone');
  if (!r) return stop('unknownRecipe');
  const reason = blocker(r, env);
  if (reason) return stop(reason);
  if (s.cooldown > 1) return { state: { session: { ...s, cooldown: s.cooldown - 1 } }, events: [] };

  const events: SmithingEvent[] = r.inputs.map((i) => ({
    type: 'itemConsumed',
    itemId: i.itemId,
    quantity: i.quantity,
  }));
  const failed = !ctx.rng.chance(successRate(r, env.level(SKILL)));
  if (failed) {
    events.push({
      type: 'smeltFailed',
      objectId: s.objectId,
      recipeId: r.id,
      message: r.failMessage ?? '',
    });
  } else {
    events.push(
      {
        type: 'itemGathered',
        skill: SKILL,
        nodeId: s.objectId,
        itemId: r.outputId,
        quantity: r.outputQuantity,
      },
      r.facility === 'furnace'
        ? {
            type: 'barSmelted',
            objectId: s.objectId,
            recipeId: r.id,
            barId: r.outputId,
            message: r.message,
          }
        : {
            type: 'itemSmithed',
            objectId: s.objectId,
            recipeId: r.id,
            itemId: r.outputId,
            message: r.message,
          },
      { type: 'xpGranted', skill: SKILL, amount: r.xp, source: r.id },
    );
  }

  const remaining = s.remaining === null ? null : s.remaining - 1;
  const next = { ...s, remaining, cooldown: r.ticksPerAction };
  if (remaining !== null && remaining < 1) {
    events.push(stopped(s, 'done'));
    return { state: { session: null }, events };
  }
  // Out of materials after this make? Stop now with a message rather than next tick.
  const after = r.inputs.some((i) => env.count(i.itemId) - i.quantity < i.quantity);
  if (after) {
    events.push(stopped(s, 'missingMaterials'));
    return { state: { session: null }, events };
  }
  return { state: { session: next }, events };
}
