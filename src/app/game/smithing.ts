/** Smithing wiring: the picker panel, the env the module needs, applying its events. */
import type { TickContext, TickResult } from '@core/contracts';
import type { System } from '@core/engine';
import { hasTool } from '@core/equipment';
import { addItem, countItem, itemIds, removeItem } from '@core/inventory';
import { getLevel, isSkillId } from '@core/progression';
import {
  canMake,
  getSmithingRecipe,
  recipesFor,
  SMITHING_STOP_MESSAGES,
  startSmithing,
  stopSmithing,
  tickSmithing,
} from '@features/skills/smithing';
import type { SmithFacility, SmithingEnv, SmithingEvent } from '@features/skills/smithing';
import type { AppEvent, Content } from '@app/registry';
import { addChat, addImportantChat } from '@app/game/chat';
import { grantXp } from '@app/game/systems';
import type { GameState } from '@app/game/types';

export type SmithingGroup = SmithFacility;
export const isSmithingGroup = (g: unknown): g is SmithingGroup => g === 'furnace' || g === 'anvil';

/** What the smithing loop needs to know, read from the current game state. */
export function smithingEnv(state: GameState, content: Content): SmithingEnv {
  const level = (skill: string): number =>
    isSkillId(skill) ? getLevel(state.progression, skill) : 1;
  return {
    level,
    count: (itemId) => countItem(state.inventory, itemId),
    hasTool: (kind) => hasTool(content.tools, kind, itemIds(state.inventory), level),
    facilityActive: (objectId) => content.objects.has(objectId),
  };
}

/** Open the picker for a furnace or anvil the player stands beside. */
export const openSmithingPicker = (
  state: GameState,
  objectId: string,
  group: SmithingGroup,
): GameState => ({ ...state, smithingPicker: { objectId, group }, talk: null });

export const closeSmithingPicker = (state: GameState): GameState =>
  state.smithingPicker === null ? state : { ...state, smithingPicker: null };

export interface SmithingRecipeView {
  id: string;
  name: string;
  outputItemId: string;
  outputQuantity: number;
  inputs: readonly { itemId: string; quantity: number }[];
  level: number;
  xp: number;
  canMake: boolean;
  /** Plain-text reasons it cannot be made now (empty when it can). */
  reasons: string[];
}

/** The recipes the picker lists for a furnace/anvil, with why each is (not) makeable. */
export function smithingPickerView(
  game: GameState,
  group: SmithingGroup,
  content: Content,
): SmithingRecipeView[] {
  const env = smithingEnv(game, content);
  return recipesFor(group).map((r) => {
    const c = canMake(r, env);
    return {
      id: r.id,
      name: content.items.get(r.outputId)?.name ?? r.outputId,
      outputItemId: r.outputId,
      outputQuantity: r.outputQuantity,
      inputs: r.inputs,
      level: r.levelRequired,
      xp: r.xp,
      canMake: c.ok,
      reasons: c.reasons,
    };
  });
}

/** Start making `quantity` (null = all) of a recipe at the open picker's furnace/anvil; closes the picker. */
export function smith(
  state: GameState,
  content: Content,
  recipeId: string,
  quantity: number | null,
): GameState {
  const picker = state.smithingPicker;
  const recipe = getSmithingRecipe(recipeId);
  if (!picker || !recipe) return state;
  const s: GameState = { ...state, smithingPicker: null };
  const r = startSmithing(
    picker.objectId,
    picker.group,
    recipeId,
    quantity,
    smithingEnv(s, content),
  );
  if (!r.ok) {
    return addImportantChat(s, SMITHING_STOP_MESSAGES[r.error]);
  }
  return applySmithingEvents({ ...s, smithing: r.value.state }, r.value.events, [], content);
}

/** Drop the smithing session and any open picker. */
export const cancelSmithing = (state: GameState): GameState => ({
  ...state,
  smithing: stopSmithing(state.smithing).state,
  smithingPicker: null,
});

function applySmithingEvents(
  input: GameState,
  list: readonly SmithingEvent[],
  out: AppEvent[],
  content: Content,
): GameState {
  let state = input;
  for (const e of list) {
    out.push(e);
    switch (e.type) {
      case 'itemConsumed': {
        const r = removeItem(state.inventory, e.itemId, e.quantity);
        if (r.ok) state = { ...state, inventory: r.value };
        break;
      }
      case 'itemGathered': {
        const r = addItem(state.inventory, content.items, e.itemId, e.quantity);
        if (r.ok) state = { ...state, inventory: r.value };
        break;
      }
      case 'barSmelted':
      case 'itemSmithed':
      case 'smeltFailed':
        state = addChat(state, e.message);
        // One strike per smithing action (sound plays the anvil/furnace tap, like mining's pick tap).
        out.push({ type: 'swingImpact', skill: 'smithing' });
        break;
      case 'xpGranted':
        state = grantXp(state, e.skill, e.amount, out);
        break;
      case 'smithingStopped':
        if (e.message) state = addImportantChat(state, e.message);
        break;
      default:
        break;
    }
  }
  return state;
}

/** One smithing tick per game tick; applies the events (inventory, XP, chat). */
export function createSmithingSystem(content: Content): System<GameState, AppEvent> {
  return (state: GameState, ctx: TickContext): TickResult<GameState, AppEvent> => {
    if (!state.smithing.session) return { state, events: [] };
    const tick = tickSmithing(state.smithing, ctx, smithingEnv(state, content));
    const events: AppEvent[] = [];
    const next = applySmithingEvents(
      { ...state, smithing: tick.state },
      tick.events,
      events,
      content,
    );
    return { state: next, events };
  };
}
