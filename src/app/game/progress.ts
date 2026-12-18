/** Progression glue: feeds a tick's (or action's) events to quests and achievements, and pays achievement rewards. */
import type { GameEvent } from '@core/contracts';
import { totalLevel, getLevel, isSkillId } from '@core/progression';
import { add as addCoins } from '@features/economy';
import { ACHIEVEMENT_DEFS, applyEvents } from '@features/achievements';
import type {
  AchievementCtx,
  AchievementReward,
  AchievementUnlocked,
} from '@features/achievements';
import { QUESTS, questDone } from '@features/story';
import { namedLocations } from '@features/world';
import type { AppEvent, Content } from '@app/registry';
import { addImportantChat } from '@app/game/chat';
import { giveItems, questInputs, syncQuests } from '@app/game/quests';
import { grantXp } from '@app/game/xp';
import type { GameState } from '@app/game/types';

const BRONZE_SET: Readonly<Record<string, string>> = {
  head: 'bronze_helm',
  body: 'bronze_platebody',
  legs: 'bronze_platelegs',
  shield: 'bronze_kiteshield',
};
const SHRINE_RANGE = 1;

/** The achievement module's read-only view of the game. */
export function achievementCtx(game: GameState, tick: number): AchievementCtx {
  const tutorials = QUESTS.filter((q) => q.tutorial);
  return {
    tick,
    skillLevel: (id) => (isSkillId(id) ? getLevel(game.progression, id) : 0),
    totalLevel: () => totalLevel(game.progression),
    questPoints: () => game.quests.questPoints,
    questDone: (id) => questDone(game.quests, id),
    flag: (id) => {
      if (id === 'all_tutorials_done')
        return tutorials.length > 0 && tutorials.every((q) => questDone(game.quests, q.id));
      if (id === 'full_bronze_set')
        return Object.entries(BRONZE_SET).every(
          ([slot, item]) => (game.equipment as unknown as Record<string, unknown>)[slot] === item,
        );
      return game.flags.includes(id);
    },
  };
}

/** Normalise events into the achievement inputs (see features/achievements/data.ts header). */
export function achievementInputs(
  before: GameState,
  after: GameState,
  events: readonly AppEvent[],
  monsterDefs: readonly string[],
): GameEvent[] {
  const out: GameEvent[] = monsterDefs.map((monster) => ({ type: 'monsterKilled', monster }));
  for (const e of events) {
    const r = e as unknown as Record<string, unknown>;
    const type: string = e.type;
    if (type === 'itemGathered')
      out.push({ type: 'itemGained', item: r.itemId, qty: r.quantity } as GameEvent);
    else if (type === 'groundItemTaken')
      out.push({ type: 'itemGained', item: r.itemId, qty: r.qty } as GameEvent);
    else if (type === 'bonesBuried')
      out.push({ type: 'bonesBuried', itemId: r.itemId } as GameEvent);
    else if (type === 'prayerRecharged') out.push({ type: 'prayerRecharged' });
    else if (type === 'coinsChanged' && typeof r.delta === 'number' && r.delta > 0)
      out.push({ type: 'coinsEarned', amount: r.delta } as GameEvent);
  }
  if (!before.bankOpen && after.bankOpen)
    out.push({ type: 'locationVisited', location: 'bank' } as GameEvent);
  const shrine = namedLocations.shrine?.tile;
  const p = after.movement.position;
  if (shrine && Math.max(Math.abs(p.x - shrine.x), Math.abs(p.y - shrine.y)) <= SHRINE_RANGE)
    out.push({ type: 'locationVisited', location: 'shrine' } as GameEvent);
  return out;
}

function payReward(
  game: GameState,
  content: Content,
  reward: AchievementReward,
  out: AppEvent[],
): GameState {
  let s = game;
  if (reward.coins) {
    const r = addCoins(s.wallet, reward.coins);
    out.push(...r.events);
    s = { ...s, wallet: r.state };
  }
  for (const x of reward.xp ?? []) s = grantXp(s, x.skill, x.amount, out);
  if (reward.items?.length)
    s = giveItems(
      s,
      content,
      reward.items.map((i) => ({ itemId: i.id, count: i.qty })),
    );
  return s;
}

const achievementName = (id: string): string =>
  ACHIEVEMENT_DEFS.find((d) => d.id === id)?.name ?? id;

/** Feed inputs to achievements; each unlock pays its reward, says so in chat and emits `achievementUnlocked`. */
export function syncAchievements(
  game: GameState,
  content: Content,
  inputs: readonly GameEvent[],
  out: AppEvent[],
  tick = game.tick,
): GameState {
  let s = game;
  // A reward (xp, coins) can satisfy another achievement, so re-check a few times.
  for (let i = 0; i < 3; i++) {
    const r = applyEvents(
      ACHIEVEMENT_DEFS,
      s.achievements,
      i === 0 ? inputs : [],
      achievementCtx(s, tick),
    );
    if (r.state === s.achievements && r.events.length === 0) return s;
    s = { ...s, achievements: r.state };
    for (const e of r.events as AchievementUnlocked[]) {
      out.push(e as AppEvent);
      s = addImportantChat(s, `Achievement unlocked: ${achievementName(e.id)}`);
      if (e.reward) s = payReward(s, content, e.reward, out);
    }
    if (r.events.length === 0) return s;
  }
  return s;
}

/** One feed of events (a tick or an action) to quests, then achievements. */
export function feedProgress(
  before: GameState,
  after: GameState,
  events: AppEvent[],
  content: Content,
  tick: number,
): GameState {
  const qInputs = questInputs(before, after, events, content);
  const killed = qInputs.flatMap((q) => (q.type === 'monsterKilled' ? [String(q.monster)] : []));
  const s = syncQuests(after, content, qInputs, events);
  return syncAchievements(s, content, achievementInputs(before, s, events, killed), events, tick);
}
