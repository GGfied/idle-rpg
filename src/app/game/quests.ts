/** Glue between the story quest system and the joined game: context, event feed, intents, rewards. */
import type { Requirement } from '@core/contracts';
import { addItem, countItem, removeItem } from '@core/inventory';
import { dropGroundItem } from '@core/items';
import { getLevel, isSkillId } from '@core/progression';
import { add as addCoins } from '@features/economy';
import { QUESTS, applyEvents, startQuest } from '@features/story';
import type { InputEvent, QuestContext, QuestEvent, QuestReward } from '@features/story';
import type { AppEvent, Content } from '@app/registry';
import { addChat, addImportantChat } from '@app/game/chat';
import { evaluate } from '@app/game/requirements';
import { grantXp } from '@app/game/xp';
import type { GameState } from '@app/game/types';

/** The quest system's read-only view of the game. */
export function questContext(game: GameState, content: Content): QuestContext {
  return {
    itemCount: (id) => countItem(game.inventory, id),
    skillLevel: (id) => (isSkillId(id) ? getLevel(game.progression, id) : 0),
    flag: (id) => game.flags.includes(id),
    evaluate: (r: Requirement) => evaluate(game, r, content.items),
  };
}

const questName = (id: string): string => QUESTS.find((q) => q.id === id)?.name ?? id;
const itemName = (content: Content, id: string): string =>
  (content.items.get(id)?.name ?? id).toLowerCase();

export function giveItems(
  game: GameState,
  content: Content,
  items: NonNullable<QuestReward['items']>,
): GameState {
  let s = game;
  for (const it of items) {
    const r = addItem(s.inventory, content.items, it.itemId, it.count);
    if (r.ok) {
      s = addChat(
        { ...s, inventory: r.value },
        `You receive ${it.count} x ${itemName(content, it.itemId)}.`,
      );
      continue;
    }
    // Bag full: it lands on the ground under the player.
    const { x, y } = s.movement.position;
    const d = dropGroundItem(
      s.ground,
      { itemId: it.itemId, qty: it.count, x, y, tick: s.tick },
      content.items,
    );
    s = addImportantChat(
      { ...s, ground: d.state },
      `Your bag is full: the ${itemName(content, it.itemId)} drops to the ground.`,
    );
  }
  return s;
}

/** Pay out one reward: xp, wallet coins (never an item), items, flags. Quest points are already added. */
export function applyReward(
  game: GameState,
  content: Content,
  reward: QuestReward,
  out: AppEvent[],
): GameState {
  let s = game;
  for (const [skill, amount] of Object.entries(reward.xp ?? {})) s = grantXp(s, skill, amount, out);
  if (reward.coins) {
    const r = addCoins(s.wallet, reward.coins);
    out.push(...r.events);
    s = { ...s, wallet: r.state };
  }
  if (reward.items) s = giveItems(s, content, reward.items);
  const flags = [...(reward.flags ?? []), ...(reward.unlocks ?? [])];
  if (flags.length) s = { ...s, flags: [...new Set([...s.flags, ...flags])] };
  return s;
}

function noteQuestEvents(game: GameState, content: Content, events: QuestEvent[], out: AppEvent[]) {
  let s = game;
  for (const e of events) {
    out.push(e as AppEvent);
    if (e.type === 'questStarted')
      s = addImportantChat(s, `Quest started: ${questName(e.questId)}`);
    else if (e.type === 'questStepCompleted') {
      const def = QUESTS.find((q) => q.id === e.questId);
      if (def && e.step < def.steps.length - 1)
        s = addImportantChat(s, `Quest updated: ${def.name}`);
    } else if (e.type === 'questCompleted') {
      s = addImportantChat(s, `Congratulations, you've completed ${questName(e.questId)}!`);
      s = applyReward(s, content, e.reward, out);
    }
  }
  return s;
}

/** Feed events (and the current state) to every in-progress quest; rewards and chat follow. Pass [] to re-check. */
export function syncQuests(
  game: GameState,
  content: Content,
  events: readonly InputEvent[],
  out: AppEvent[],
): GameState {
  let s = game;
  // A reward can satisfy another quest's state step, so loop until nothing completes.
  for (let i = 0; i < 4; i++) {
    const r = applyEvents(QUESTS, s.quests, i === 0 ? events : [], questContext(s, content));
    if (r.events.length === 0) return r.state === s.quests ? s : { ...s, quests: r.state };
    s = noteQuestEvents({ ...s, quests: r.state }, content, r.events, out);
  }
  return s;
}

/** Dialogue intent startQuest: failure says why in chat. */
export function startQuestIntent(
  game: GameState,
  content: Content,
  questId: string,
  out: AppEvent[],
): GameState {
  const r = startQuest(QUESTS, game.quests, questId, questContext(game, content));
  if (!r.ok) {
    const why =
      r.error === 'requirementsUnmet'
        ? "You aren't ready for that quest yet."
        : r.error === 'alreadyStarted'
          ? 'You have already started that quest.'
          : 'There is no such quest.';
    return addImportantChat(game, why);
  }
  const s = noteQuestEvents({ ...game, quests: r.value.state }, content, r.value.events, out);
  return syncQuests(s, content, [], out);
}

/** Dialogue intent takeItem: remove from the bag; false when the player no longer has them. */
export function takeItemIntent(
  game: GameState,
  content: Content,
  itemId: string,
  count: number,
): { state: GameState; ok: boolean } {
  const r = removeItem(game.inventory, itemId, count);
  if (!r.ok)
    return {
      state: addImportantChat(game, `You don't have ${count} x ${itemName(content, itemId)}.`),
      ok: false,
    };
  return { state: { ...game, inventory: r.value }, ok: true };
}

/** Raw skill and prayer events quests count as they are (payload fields are matched by `where`). */
const PASS_THROUGH: ReadonlySet<string> = new Set([
  'itemGathered',
  'itemCooked',
  'barSmelted',
  'itemSmithed',
  'bonesBuried',
  'prayerActivated',
  'altarPrayed',
]);

/** Normalise a tick's events into the quest inputs: kills by monster def id, dialogue opening by npc id. */
export function questInputs(
  before: GameState,
  after: GameState,
  events: readonly AppEvent[],
  content: Content,
): InputEvent[] {
  const inputs: InputEvent[] = [];
  for (const e of events) {
    if (PASS_THROUGH.has(e.type)) {
      inputs.push({ ...e });
      continue;
    }
    if (e.type !== 'targetDied') continue;
    const id = (e as { target: string }).target;
    const def = (after.monsters.instances[id] ?? before.monsters.instances[id])?.defId;
    if (def) inputs.push({ type: 'monsterKilled', monster: def });
  }
  const t = after.talk;
  if (t && before.talk?.spawnId !== t.spawnId) {
    const npc = content.npcs.get(t.spawnId);
    if (npc) inputs.push({ type: 'npcTalkedTo', npc: npc.npcId });
  }
  return inputs;
}
