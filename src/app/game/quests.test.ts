import { describe, expect, it } from 'vitest';
import { addItem, countItem } from '@core/inventory';
import { SAVE_KEY, createSaveManager, createMemoryStorage } from '@core/persistence';
import { getLevel } from '@core/progression';
import { seededRng } from '@test-utils/index';
import { currentView, questStatus } from '@features/story';
import { CONTENT, SAVE_SCHEMA } from '@app/registry';
import { createAppStore } from '@app/store';
import { interactNpc } from '@app/game/actions';
import { attackMonster } from '@app/game/combatActions';
import { advanceTalk, startTalk } from '@app/game/dialogue';
import { newGame, fromSave } from '@app/game/newGame';
import { startQuestIntent } from '@app/game/quests';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

describe('quests through the real tick', { timeout: 60_000 }, () => {
  const rng = seededRng(5);
  let tick = 1;
  const run = (g: GameState, until: (s: GameState) => boolean, max = 400): GameState => {
    let s = g;
    for (let i = 0; i < max && !until(s); i++) s = step(s, { tick: ++tick, rng }).state;
    return s;
  };
  const give = (g: GameState, itemId: string, n: number): GameState => {
    const r = addItem(g.inventory, CONTENT.items, itemId, n);
    if (!r.ok) throw new Error('bag full');
    return { ...g, inventory: r.value };
  };
  const chatHas = (g: GameState, text: string) => g.chat.some((l) => l.text.includes(text));
  /** Say-through until a choice shows, then pick the option containing `text`; repeat until closed. */
  const converse = (g: GameState, ...picks: string[]): GameState => {
    let s = g;
    for (let i = 0; i < 30 && s.talk; i++) {
      const v = currentView(s.talk.dialogue);
      if (v && v.choices.length > 0) {
        const want = picks.shift();
        const idx = v.choices.findIndex((c) => want !== undefined && c.text.includes(want));
        s = advanceTalk(s, CONTENT, idx >= 0 ? idx : v.choices.length - 1);
      } else s = advanceTalk(s, CONTENT);
    }
    return s;
  };
  const killRat = (g: GameState): GameState => {
    const warm = step(g, { tick: ++tick, rng }).state;
    const inst = Object.values(warm.monsters.instances).find((m) => m.defId === 'rat')!;
    const here = warm.movement.position;
    const pos = { x: here.x + 1, y: here.y };
    const placed = { ...inst, pos, home: pos, hp: 1, mode: 'idle' as const };
    const monsters = {
      ...warm.monsters,
      instances: { ...warm.monsters.instances, [inst.id]: placed },
    };
    const s = attackMonster({ ...warm, monsters }, CONTENT, inst.id);
    return run(s, (x) => x.monsters.instances[inst.id]?.mode === 'dead');
  };

  it('rats: kill 5 rats, talk to the banker, rewards land', () => {
    let s = converse(
      startTalk(newGame(CONTENT), 'banker_1', 'banker_greeting'),
      'odd jobs',
      "I'll deal",
    );
    expect(questStatus(s.quests, 'rats_in_the_strongroom')).toBe('inProgress');
    expect(chatHas(s, 'Quest started: Rats in the Strongroom')).toBe(true);
    const coins = s.wallet.coins;
    const full = s.hp.current;
    for (let i = 0; i < 5; i++) {
      expect(s.quests.quests.rats_in_the_strongroom?.step).toBe(0);
      // Combat rolls are seeded but shift with content; a miss streak can even kill the player, so retry.
      const before = s.quests.quests.rats_in_the_strongroom?.counters?.cull ?? 0;
      for (let tries = 0; tries < 10; tries++) {
        s = killRat({ ...s, hp: { ...s.hp, current: full } });
        if ((s.quests.quests.rats_in_the_strongroom?.counters?.cull ?? 0) > before) break;
      }
    }
    expect(s.quests.quests.rats_in_the_strongroom?.step).toBe(1);
    expect(chatHas(s, 'Quest updated: Rats in the Strongroom')).toBe(true);
    s = run(
      interactNpc(s, CONTENT, 'banker_1'),
      (x) => x.talk !== null || x.quests.questPoints > 0,
    );
    expect(questStatus(s.quests, 'rats_in_the_strongroom')).toBe('complete');
    expect(s.quests.questPoints).toBe(1);
    expect(chatHas(s, "Congratulations, you've completed Rats in the Strongroom!")).toBe(true);
    expect(s.wallet.coins).toBeGreaterThanOrEqual(coins + 40);
    expect(countItem(s.inventory, 'bronze_dagger')).toBe(1);
    expect(getLevel(s.progression, 'attack') + s.progression.xp.attack).toBeGreaterThan(60);
  });

  it('quills: 10 feathers advance the quest, hand-in completes it, coins not items', () => {
    let s = converse(
      startTalk(newGame(CONTENT), 'banker_2', 'banker_f_greeting'),
      'odd jobs',
      "I'll fetch",
    );
    expect(questStatus(s.quests, 'quills_for_the_clerk')).toBe('inProgress');
    expect(s.quests.quests.quills_for_the_clerk?.step).toBe(0);
    s = step(give(s, 'feather', 10), { tick: ++tick, rng }).state;
    expect(s.quests.quests.quills_for_the_clerk?.step).toBe(1);
    const coins = s.wallet.coins;
    const crafting = s.progression.xp.crafting;
    s = converse(startTalk(s, 'banker_2', 'banker_f_greeting'), 'feathers', 'Ten feathers');
    expect(questStatus(s.quests, 'quills_for_the_clerk')).toBe('complete');
    expect(countItem(s.inventory, 'feather')).toBe(0);
    expect(s.wallet.coins).toBe(coins + 30);
    expect(s.progression.xp.crafting).toBeGreaterThan(crafting);
    expect(CONTENT.items.get('coins')).toBeUndefined();
  });

  it('blade: locked below Smithing 5, then sword + chicken hand-in completes', () => {
    const low = newGame(CONTENT);
    const s0 = startQuestIntent(low, CONTENT, 'a_blade_for_brannoc', []);
    expect(questStatus(s0.quests, 'a_blade_for_brannoc')).toBe('notStarted');
    expect(s0.chat.at(-1)?.text).toContain("aren't ready");
    const store = createAppStore(low);
    const entry = store.getState().questJournal.entries.find((e) => e.id === 'a_blade_for_brannoc');
    expect(entry?.status).toBe('locked');
    expect(entry?.requirementTexts.join(' ')).toMatch(/Smithing 5 \(you: 1\)/);

    const skilled: GameState = {
      ...low,
      progression: { xp: { ...low.progression.xp, smithing: 400 } },
    };
    let s = startQuestIntent(skilled, CONTENT, 'a_blade_for_brannoc', []);
    expect(questStatus(s.quests, 'a_blade_for_brannoc')).toBe('inProgress');
    s = step(give(s, 'bronze_sword', 1), { tick: ++tick, rng }).state;
    expect(s.quests.quests.a_blade_for_brannoc?.step).toBe(1);
    s = step(give(s, 'cooked_chicken', 2), { tick: ++tick, rng }).state;
    expect(s.quests.quests.a_blade_for_brannoc?.step).toBe(2);
    s = converse(
      startTalk(s, 'arms_trader_1', 'arms_trader_greeting'),
      'order',
      'Here is the sword',
      'lunch',
    );
    expect(questStatus(s.quests, 'a_blade_for_brannoc')).toBe('complete');
    expect(s.quests.questPoints).toBe(2);
    expect(countItem(s.inventory, 'bronze_sword')).toBe(0);
    expect(countItem(s.inventory, 'cooked_chicken')).toBe(0);
  });

  it('a full bag drops the item reward to the ground', () => {
    let s = converse(
      startTalk(newGame(CONTENT), 'banker_1', 'banker_greeting'),
      'odd jobs',
      "I'll deal",
    );
    for (let i = 0; i < 5; i++) s = killRat(s);
    let full = s;
    for (let i = 0; i < 40; i++) {
      const r = addItem(full.inventory, CONTENT.items, 'logs', 1);
      if (!r.ok) break;
      full = { ...full, inventory: r.value };
    }
    full = run(interactNpc(full, CONTENT, 'banker_1'), (x) => x.quests.questPoints > 0);
    expect(questStatus(full.quests, 'rats_in_the_strongroom')).toBe('complete');
    expect(full.ground.items.some((g) => g.itemId === 'bronze_dagger')).toBe(true);
  });

  it('save round trip mid-quest keeps progress; the v5 fixture loads with empty quests', () => {
    let s = converse(
      startTalk(newGame(CONTENT), 'banker_1', 'banker_greeting'),
      'odd jobs',
      "I'll deal",
    );
    s = killRat(killRat(s));
    const storage = createMemoryStorage();
    const m = createSaveManager({ schema: SAVE_SCHEMA, storage, now: () => 1 });
    expect(m.load().ok).toBe(true);
    expect(m.save(s).ok).toBe(true);
    const loaded = createSaveManager({ schema: SAVE_SCHEMA, storage, now: () => 2 }).load();
    expect(loaded.ok && loaded.value).toBeTruthy();
    if (!loaded.ok || !loaded.value) return;
    const back = fromSave(loaded.value, CONTENT);
    expect(back.quests.quests.rats_in_the_strongroom).toEqual(
      s.quests.quests.rats_in_the_strongroom,
    );
    expect(back.quests.quests.rats_in_the_strongroom?.counters.cull).toBe(2);

    const oldStorage = createMemoryStorage();
    // A v5 envelope: the real current save with the quests slice removed and the old version stamped.
    const env = JSON.parse(
      String(storage.get(SAVE_KEY).ok && (storage.get(SAVE_KEY) as { value: string }).value),
    );
    delete env.data.quests;
    env.version = 5;
    oldStorage.set(SAVE_KEY, JSON.stringify(env));
    const old = createSaveManager({
      schema: SAVE_SCHEMA,
      storage: oldStorage,
      now: () => 3,
    }).load();
    expect(old.ok ? null : old.error).toBeNull();
    if (old.ok && old.value) expect(old.value.quests).toEqual({ quests: {}, questPoints: 0 });
  });

  it('a corrupt quests slice does not fail the load', () => {
    for (const bad of [
      null,
      5,
      'x',
      [],
      { quests: 7 },
      { quests: { rats_in_the_strongroom: 3 } },
    ]) {
      const r = SAVE_SCHEMA.slices.quests.deserialize(bad);
      expect(r.ok).toBe(true);
    }
  });

  it('the store exposes the journal and queues the completion popup', () => {
    const store = createAppStore(newGame(CONTENT));
    expect(store.getState().questJournal.entries.map((e) => e.id)).toEqual(
      expect.arrayContaining([
        'quills_for_the_clerk',
        'rats_in_the_strongroom',
        'a_blade_for_brannoc',
      ]),
    );
    const before = store.getState().questJournal;
    store.getState().say('hello');
    expect(store.getState().questJournal).toBe(before);
    store
      .getState()
      .noteEvents([
        { type: 'questCompleted', questId: 'quills_for_the_clerk', reward: { coins: 30 } },
      ] as never);
    const q = store.getState().questCompleteQueue;
    expect(q).toHaveLength(1);
    expect(q[0]?.name).toBe('Quills for the Clerk');
    store.getState().dismissQuestComplete();
    expect(store.getState().questCompleteQueue).toHaveLength(0);
  });
});
