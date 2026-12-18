/** Quest-point unlocks in the world: walking through the Old Grove gate and riding the carts. Glue only. */
import { spend } from '@features/economy';
import {
  TRAVEL_DESTINATIONS,
  TRAVEL_FEE,
  travelBlockReason,
  useOption,
} from '@features/facilities';
import { isAdjacentTo, setPath } from '@features/movement';
import { CART_DESTINATIONS, namedLocations } from '@features/world';
import type { AppEvent, Content } from '@app/registry';
import { cancelActions } from '@app/game/cancel';
import { addChat, addImportantChat } from '@app/game/chat';
import { requirementContext } from '@app/game/requirements';
import type { GameState } from '@app/game/types';

/** Walk straight through a gate: onto its tile, then the tile beyond (inside <-> outside). */
export function passGate(state: GameState, content: Content, objectId: string): GameState {
  const obj = content.objects.get(objectId);
  if (!obj) return state;
  const here = state.movement.position;
  const dx = obj.x - here.x;
  const dy = obj.y - here.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return state;
  const opt = useOption(obj.kind, 'open', requirementContext(state, content.items));
  if (opt.ok && opt.value.kind === 'blocked')
    return addImportantChat(state, `You can't use that yet. ${opt.value.reason}.`);
  const beyond = { x: obj.x + dx, y: obj.y + dy };
  if (!content.grid.isWalkable(beyond.x, beyond.y)) return state;
  return { ...state, movement: setPath(state.movement, [{ x: obj.x, y: obj.y }, beyond]) };
}

/** The cart stop's intent: ask the store to open the destination list (see `travelChoices`). */
export const openTravel = (state: GameState, objectId: string): GameState => ({
  ...state,
  travel: { fromId: objectId },
});

export interface TravelChoice {
  destId: string;
  name: string;
  /** Unmet requirement text; the choice is shown greyed with it. */
  locked?: string;
}

/** The other stops, each with why it is locked (if it is). */
export function travelChoices(state: GameState, content: Content, fromId: string): TravelChoice[] {
  const ctx = requirementContext(state, content.items);
  return Object.keys(CART_DESTINATIONS)
    .filter((id) => id !== fromId && Object.hasOwn(TRAVEL_DESTINATIONS, id))
    .map((destId) => {
      const locked = travelBlockReason(destId, ctx);
      return {
        destId,
        name: `${TRAVEL_DESTINATIONS[destId]?.name ?? destId} (${TRAVEL_FEE} coins)`,
        ...(locked === undefined ? {} : { locked }),
      };
    });
}

/** Ride the cart from a stop you stand beside: pay the fee, drop everything you were doing, arrive. */
export function travelTo(
  state: GameState,
  content: Content,
  fromId: string,
  destId: string,
  out: AppEvent[],
): GameState {
  const from = content.objects.get(fromId);
  const dest = Object.hasOwn(TRAVEL_DESTINATIONS, destId) ? TRAVEL_DESTINATIONS[destId] : undefined;
  const tile = Object.hasOwn(CART_DESTINATIONS, destId)
    ? namedLocations[CART_DESTINATIONS[destId] ?? '']?.tile
    : undefined;
  if (!from || from.kind !== 'cart_stop' || !dest || !tile) return state;
  if (!isAdjacentTo(state.movement.position, from))
    return addImportantChat(state, 'You are too far from the cart.');
  const ctx = requirementContext(state, content.items);
  const opt = useOption('cart_stop', 'travel', ctx);
  const reason =
    opt.ok && opt.value.kind === 'blocked' ? opt.value.reason : travelBlockReason(destId, ctx);
  if (reason !== undefined) return addImportantChat(state, `You can't use that yet. ${reason}.`);
  const paid = spend(state.wallet, TRAVEL_FEE);
  if (!paid.ok) return addImportantChat(state, `You need ${TRAVEL_FEE} coins for the cart.`);
  out.push(...paid.value.events);
  const s = cancelActions({ ...state, wallet: paid.value.state });
  const moved = {
    ...s,
    movement: { ...setPath(s.movement, []), position: { x: tile.x, y: tile.y } },
  };
  return addChat(moved, `The cart rattles you to ${dest.name}.`);
}
