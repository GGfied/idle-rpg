/** Applies the intents that facilities, NPC options and dialogue produce (they are plain data). */
import { addChat } from '@app/game/chat';
import { openTravel, passGate } from '@app/game/travel';
import { prayAtAltar } from '@app/game/prayer';
import type { AppEvent, Content } from '@app/registry';
import { openShop } from '@app/game/shop';
import { isSmithingGroup, openSmithingPicker } from '@app/game/smithing';
import type { GameState } from '@app/game/types';

export type AppIntent = { type: string; [key: string]: unknown };

/**
 * openPanel 'bankPanel' opens the bank, 'depositPanel' the deposit-only chest. Other intents are not wired yet (no owner module takes them):
 * they say so in chat instead of silently doing nothing.
 */
export function applyIntent(
  state: GameState,
  intent: AppIntent,
  out: AppEvent[] = [],
  content?: Content,
): GameState {
  if (typeof intent.objectId === 'string') {
    if (intent.type === 'passGate' && content) return passGate(state, content, intent.objectId);
    if (intent.type === 'openTravel') return openTravel(state, intent.objectId);
  }
  if (intent.type === 'prayAtAltar') return prayAtAltar(state, out);
  if (intent.type === 'openPanel' && intent.panel === 'bankPanel')
    return { ...state, bankOpen: true, bankMode: 'full' };
  if (intent.type === 'openPanel' && intent.panel === 'depositPanel')
    return { ...state, bankOpen: true, bankMode: 'depositOnly' };
  if (intent.type === 'openShop' && typeof intent.shopId === 'string')
    return openShop(state, intent.shopId);
  if (
    intent.type === 'openPanel' &&
    typeof intent.panel === 'string' &&
    intent.panel.startsWith('shop:')
  )
    return openShop(state, intent.panel.slice('shop:'.length));
  if (
    intent.type === 'startRecipe' &&
    typeof intent.objectId === 'string' &&
    isSmithingGroup(intent.recipeGroup)
  )
    return openSmithingPicker(state, intent.objectId, intent.recipeGroup);
  // TODO: startRecipe (crafting runners), giveItem, grantXp once an owner exposes them.
  return addChat(state, 'Nothing interesting happens.');
}
