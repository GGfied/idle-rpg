/** Starts, advances and closes the conversation held in `GameState.talk`. */
import type { Requirement } from '@core/contracts';
import { addItem } from '@core/inventory';
import type { ItemRegistry } from '@core/items';
import type { AppEvent } from '@app/registry';
import { advance, getDialogue, startDialogue } from '@features/story';
import type { DialogueIntent, DialogueState } from '@features/story';
import type { Content } from '@app/registry';
import { addChat } from '@app/game/chat';
import { applyIntent } from '@app/game/intents';
import { startQuestIntent, syncQuests, takeItemIntent } from '@app/game/quests';
import { evaluate } from '@app/game/requirements';
import type { GameState } from '@app/game/types';

const ctxFor = (game: GameState, items?: ItemRegistry) => ({
  evaluate: (r: Requirement) => evaluate(game, r, items),
});

/** Begin a conversation with the NPC at `spawnId`. An unknown dialogue id changes nothing. */
export function startTalk(
  game: GameState,
  spawnId: string,
  dialogueId: string,
  vars?: Readonly<Record<string, string>>,
  items?: ItemRegistry,
): GameState {
  if (!getDialogue(dialogueId)) return game;
  const dialogue: DialogueState = startDialogue(dialogueId, ctxFor(game, items), vars);
  return { ...game, talk: { spawnId, dialogue } };
}

export const closeTalk = (game: GameState): GameState =>
  game.talk ? { ...game, talk: null } : game;

/** Apply what a dialogue node asked for. TODO: grantXp, startCombat once their owners expose them. */
function applyDialogueIntent(
  game: GameState,
  content: Content,
  i: DialogueIntent,
  out: AppEvent[],
  handed: { failed: boolean },
): GameState {
  if (i.type === 'openPanel') return applyIntent(game, i);
  if (i.type === 'giveItem') {
    const r = addItem(game.inventory, content.items, i.itemId, i.count ?? 1);
    return r.ok ? { ...game, inventory: r.value } : addChat(game, 'Your inventory is full.');
  }
  if (i.type === 'startQuest') return startQuestIntent(game, content, i.questId, out);
  if (i.type === 'takeItem') {
    const r = takeItemIntent(game, content, i.itemId, i.count);
    if (!r.ok) handed.failed = true;
    return r.state;
  }
  // A hand-in that failed to take its items must not set the flag that completes the step.
  if (i.type === 'setFlag' && !handed.failed)
    return { ...game, flags: game.flags.includes(i.flag) ? game.flags : [...game.flags, i.flag] };
  return game;
}

/**
 * Continue (say node) or pick a choice by index. Finishing the dialogue closes the box.
 * Quest events (started, completed, ...) are pushed to `out` so the caller can note them.
 */
export function advanceTalk(
  game: GameState,
  content: Content,
  choiceIndex?: number,
  out: AppEvent[] = [],
): GameState {
  if (!game.talk) return game;
  // Re-bind the context so requirements are judged against the game as it is now.
  const current = { ...game.talk.dialogue, ctx: ctxFor(game, content.items) };
  const r = advance(current, choiceIndex);
  let next = game;
  const handed = { failed: false };
  for (const intent of r.intents) next = applyDialogueIntent(next, content, intent, out, handed);
  next = syncQuests(next, content, [], out);
  return { ...next, talk: r.done ? null : { spawnId: game.talk.spawnId, dialogue: r.state } };
}
