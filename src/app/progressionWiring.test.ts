import { describe, expect, it } from 'vitest';
import { addItem, countItem } from '@core/inventory';
import { SAVE_KEY, createMemoryStorage, createSaveManager, decodeSave } from '@core/persistence';
import { scriptedRng } from '@test-utils/index';
import { add } from '@features/economy';
import { currentView, questStatus } from '@features/story';
import { WORLD_TREES } from '@features/world';
import { CONTENT, SAVE_SCHEMA } from '@app/registry';
import type { AppEvent } from '@app/registry';
import { createAppStore } from '@app/store';
import { interactFacility, interactNpc, interactTree } from '@app/game/actions';
import { advanceTalk, startTalk } from '@app/game/dialogue';
import { deserializeFlags } from '@app/game/flags';
import { createMovementState } from '@features/movement';
import { fromSave, newGame } from '@app/game/newGame';
import { startQuestIntent } from '@app/game/quests';
import { buyItem } from '@app/game/shop';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const fixtures = import.meta.glob('/src/core/persistence/fixtures/save-v6.json', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;
const fixtureV6 = fixtures['/src/core/persistence/fixtures/save-v6.json'] ?? '';

const rng = scriptedRng([0]);
let tick = 1000;
const run = (
  g: GameState,
  until: (s: GameState) => boolean,
  max = 300,
  events: AppEvent[] = [],
): GameState => {
  let s = g;
  for (let i = 0; i < max && !until(s); i++) {
    const r = step(s, { tick: ++tick, rng });
    s = r.state;
    events.push(...r.events);
  }
  return s;
};
const chatHas = (g: GameState, t: string) => g.chat.some((l) => l.text.includes(t));
const withCoins = (g: GameState, n: number): GameState => ({
  ...g,
  wallet: add(g.wallet, n).state,
});
const give = (g: GameState, id: string, n: number): GameState => {
  const r = addItem(g.inventory, CONTENT.items, id, n);
  if (!r.ok) throw new Error('bag full');
  return { ...g, inventory: r.value };
};
const withQp = (g: GameState, n: number): GameState => ({
  ...g,
  quests: { ...g.quests, questPoints: n },
});
const finishTalk = (g: GameState): GameState => {
  let s = g;
  for (let i = 0; i < 30 && s.talk; i++) {
    const v = currentView(s.talk.dialogue);
    s = advanceTalk(s, CONTENT, v && v.choices.length > 0 ? v.choices.length - 1 : undefined);
  }
  return s;
};

describe('progression save slices', { timeout: 30_000 }, () => {
  it('a v6 save loads into v7 with empty achievements, goals and flags', () => {
    const r = decodeSave(SAVE_SCHEMA, fixtureV6);
    if (!r.ok) throw new Error(String(r.error));
    expect(r.value.achievements).toEqual({ byId: {}, titles: [], selectedTitle: null });
    expect(r.value.goals).toEqual({ dismissed: [] });
    expect(r.value.flags).toEqual([]);
    const g = fromSave(r.value, CONTENT);
    expect(g.flags).toEqual([]);
    expect(g.goals).toEqual({ dismissed: [] });
  });

  it('flags persist across save and load; garbage flags are cleaned', () => {
    const storage = createMemoryStorage();
    const manager = createSaveManager({ schema: SAVE_SCHEMA, storage, now: () => 1 });
    const g = { ...newGame(CONTENT), flags: ['story_goblins_routed', 'unlock:x'] };
    manager.load();
    expect(manager.save(g).ok).toBe(true);
    const back = manager.load();
    expect(back.ok && back.value && back.value.flags).toEqual(['story_goblins_routed', 'unlock:x']);
    expect(storage.get(SAVE_KEY)).toBeTruthy();
    expect(deserializeFlags(['a', 'a', '', '__proto__', 'x'.repeat(81), 3, 'b'])).toEqual([
      'a',
      'b',
    ]);
    expect(deserializeFlags('nope')).toEqual([]);
  });

  it('bad achievements and goals slices fall back to defaults instead of failing the load', () => {
    const parsed = JSON.parse(fixtureV6) as { data: Record<string, unknown>; version: number };
    const bad = JSON.stringify({
      ...parsed,
      version: 7,
      data: { ...parsed.data, achievements: 5, goals: 'x', flags: { a: 1 } },
    });
    const r = decodeSave(SAVE_SCHEMA, bad);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.flags).toEqual([]);
  });
});

describe('quests and achievements through the real tick', { timeout: 60_000 }, () => {
  it('tutorial_woodcutting completes from 5 logs + the guide, rewarding an iron axe', () => {
    let s = startQuestIntent(newGame(CONTENT), CONTENT, 'tutorial_woodcutting', []);
    expect(questStatus(s.quests, 'tutorial_woodcutting')).toBe('inProgress');
    const trees = WORLD_TREES.filter((t) => t.defId === 'tree').slice(0, 5);
    for (const t of trees) {
      const spot = [
        { x: t.x, y: t.y + 1 },
        { x: t.x, y: t.y - 1 },
        { x: t.x + 1, y: t.y },
        { x: t.x - 1, y: t.y },
      ].find((p) => CONTENT.grid.isWalkable(p.x, p.y))!;
      const before = countItem(s.inventory, 'logs');
      s = { ...s, movement: createMovementState(spot) };
      s = run(interactTree(s, CONTENT, t.nodeId), (x) => countItem(x.inventory, 'logs') > before);
    }
    expect(s.quests.quests.tutorial_woodcutting?.step).toBe(1);
    s = run(
      interactNpc(s, CONTENT, 'village_guide_1'),
      (x) => x.talk !== null || x.quests.questPoints > 0,
    );
    expect(questStatus(s.quests, 'tutorial_woodcutting')).toBe('complete');
    expect(countItem(s.inventory, 'iron_axe')).toBe(1);
  });

  it('tutorial_prayer completes: bury, activate, Pray-at at full points, report', () => {
    const store = createAppStore(give(newGame(CONTENT), 'bones', 1));
    const g0 = store.getState().game;
    store.getState().setGame(startQuestIntent(g0, CONTENT, 'tutorial_prayer', []));
    store.getState().buryItem('bones');
    expect(store.getState().game.quests.quests.tutorial_prayer?.step).toBe(1);
    expect(store.getState().togglePrayer('stone_ward').ok).toBe(true);
    expect(store.getState().game.quests.quests.tutorial_prayer?.step).toBe(2);
    let s = store.getState().game;
    expect(s.prayer.current).toBe(1);
    s = run(interactFacility(s, CONTENT, 'village_altar'), (x) =>
      x.chat.some((l) => l.text.includes('already have full')),
    );
    expect(s.quests.quests.tutorial_prayer?.step).toBe(3);
    s = run(
      interactNpc(s, CONTENT, 'village_guide_1'),
      (x) => x.talk !== null || x.quests.questPoints > 0,
    );
    expect(questStatus(s.quests, 'tutorial_prayer')).toBe('complete');
  });

  it('first_logs unlocks with reward, chat line and event', () => {
    let s = newGame(CONTENT);
    const t = WORLD_TREES.find((x) => x.defId === 'tree')!;
    const spot = [
      { x: t.x, y: t.y + 1 },
      { x: t.x, y: t.y - 1 },
      { x: t.x + 1, y: t.y },
      { x: t.x - 1, y: t.y },
    ].find((p) => CONTENT.grid.isWalkable(p.x, p.y))!;
    s = { ...s, movement: createMovementState(spot) };
    const coins = s.wallet.coins;
    const events: AppEvent[] = [];
    s = run(
      interactTree(s, CONTENT, t.nodeId),
      (x) => x.achievements.byId.first_logs?.done === true,
      300,
      events,
    );
    expect(s.achievements.byId.first_logs?.done).toBe(true);
    expect(s.wallet.coins).toBeGreaterThanOrEqual(coins + 10);
    expect(chatHas(s, 'Achievement unlocked: First Cut')).toBe(true);
    expect(events.some((e) => e.type === 'achievementUnlocked')).toBe(true);
  });
});

describe('shops gated by quest points and flags', () => {
  const buy = (g: GameState, shop: string, item: string): GameState =>
    buyItem(g, CONTENT, shop, item, 1, []);

  it('guild supplies is locked at 7 QP (requirement text in chat) and open at 8', () => {
    const base = withCoins(newGame(CONTENT), 5000);
    const locked = buy(withQp(base, 7), 'guild_supplies', 'trout');
    expect(countItem(locked.inventory, 'trout')).toBe(0);
    expect(locked.chat.at(-1)?.text).toMatch(/Quest points 8 \(you: 7\)|8.*7/);
    const open = buy(withQp(base, 8), 'guild_supplies', 'trout');
    expect(countItem(open.inventory, 'trout')).toBe(1);
  });

  it('veteran stock is locked until story_goblins_routed', () => {
    const base = withCoins(newGame(CONTENT), 5000);
    const locked = buy(base, 'village_arms', 'trout');
    expect(countItem(locked.inventory, 'trout')).toBe(0);
    const open = buy({ ...base, flags: ['story_goblins_routed'] }, 'village_arms', 'trout');
    expect(countItem(open.inventory, 'trout')).toBe(1);
  });
});

describe('NPC greetings resolve through the store', () => {
  it.each([
    ['village_guide_1', 'village_guide_greeting'],
    ['quarry_foreman_1', 'quarry_foreman_greeting'],
    ['guild_clerk_1', 'guild_clerk_greeting'],
  ])('%s opens %s', (spawn, dialogue) => {
    const s = startTalk(newGame(CONTENT), spawn, dialogue, undefined, CONTENT.items);
    expect(s.talk?.dialogue).toBeDefined();
    expect(finishTalk(s).talk).toBeNull();
  });

  it('First Blood from the arms trader starts the quest and gives the spare dagger', () => {
    let s = startTalk(newGame(CONTENT), 'arms_trader_1', 'arms_trader_greeting');
    const pick = (text: string) => {
      const v = currentView(s.talk!.dialogue)!;
      s = advanceTalk(
        s,
        CONTENT,
        v.choices.findIndex((c) => c.text.includes(text)),
      );
    };
    const say = () => {
      for (let i = 0; i < 6 && s.talk && currentView(s.talk.dialogue)!.choices.length === 0; i++)
        s = advanceTalk(s, CONTENT);
    };
    say();
    pick('train me');
    pick('fight');
    say();
    const v = currentView(s.talk!.dialogue)!;
    s = advanceTalk(s, CONTENT, v.choices.length - 1 >= 0 ? 0 : undefined);
    say();
    expect(questStatus(s.quests, 'tutorial_combat')).toBe('inProgress');
    expect(countItem(s.inventory, 'bronze_dagger')).toBeGreaterThanOrEqual(1);
  });
});
