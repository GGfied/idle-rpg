import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import type { Tile } from '@core/contracts';
import type { Minimap3d } from '@app/minimap3d';
import { toggleRun } from '@features/movement';
import { isSkillId } from '@core/progression';
import type { SkillId } from '@core/progression';
import { createMemoryStorage, createPreferencesStore } from '@core/persistence';
import type { DeepPartial, Preferences, PreferencesStore } from '@core/persistence';
import { CONTENT } from '@app/registry';
import type { AppEvent, Content } from '@app/registry';
import { addImportantChat, addChat, filterNewChat } from '@app/game/chat';
import {
  bankDeposit,
  bankDepositAll,
  bankDepositToTab,
  bankWithdraw,
  closeBank,
  dropSlot,
  swapInventorySlots,
  takeGroundItem,
  useItemOn,
  lightSlot,
  cookOnFire,
  examineFire,
  examineItem,
  examineSpot,
  examineTree,
  examineFacility,
  examineNpc,
  interactFacility,
  interactNpc,
  interactTree,
  walkTo,
} from '@app/game/actions';
import type { UseTarget } from '@app/game/actions';
import { interactSpot } from '@app/game/fishing';
import { attackMonster, buryItem, examineMonster } from '@app/game/combatActions';
import { travelChoices, travelTo } from '@app/game/travel';
import { feedProgress } from '@app/game/progress';
import { buyItem, closeShop, openShop, sellItem } from '@app/game/shop';
import { closeSmithingPicker, openSmithingPicker, smith } from '@app/game/smithing';
import type { SmithingGroup } from '@app/game/smithing';
import { equipItem, unequipSlot } from '@app/game/equipment';
import type { EquipmentSlot } from '@core/equipment';
import { getNpcDef } from '@features/npc';
import { advanceTalk, closeTalk } from '@app/game/dialogue';
import type { GameState } from '@app/game/types';
import { QUESTS, questJournal } from '@features/story';
import { ACHIEVEMENT_DEFS, selectTitle } from '@features/achievements';
import { dismissGoal, pinGoal } from '@features/tutorial';
import type { Goal } from '@features/tutorial';
import { achievementsViewOf, goalsOf } from '@app/game/goals';
import type { AchievementsView } from '@app/game/goals';
import type { AchievementNotice } from '@app/ui/achievementView';
import type { DialogueState, QuestJournalEntry, QuestReward } from '@features/story';
import { questContext } from '@app/game/quests';
import { setPrayersIntent, togglePrayerIntent } from '@app/game/prayer';
import type { QuestCompleteNotice } from '@app/ui/questView';
import { SOUND_CHANNELS, applyChannel, clampVolume } from '@app/game/soundSettings';
import type { AudioControl, SoundChannel, SoundSettings } from '@app/game/soundSettings';

/** The inventory item picked with "Use", waiting for a target. */
export interface UseSelection {
  slot: number;
  itemId: string;
}
export type TabId = 'inventory' | 'equipment' | 'skills' | 'quests' | 'prayer';

export interface MenuOption {
  label: string;
  onSelect: () => void;
  /** Unmet requirement text (e.g. "Requires Mining 15 (you: 1)"); the entry is shown greyed. */
  locked?: string;
}

/** A context menu open at a client-pixel position. */
export interface MenuState {
  x: number;
  y: number;
  title: string;
  options: MenuOption[];
}

/** A save problem shown above the game. `canStartFresh` offers the "Start fresh" button. */
export interface Banner {
  text: string;
  canStartFresh: boolean;
}

/** The skill most recently trained, shown by the top-left tracker until `untilMs` (play time). */
export interface Tracker {
  skill: SkillId;
  untilMs: number;
}

/** The area name shown on screen after entering an area. Cleared by the runtime after AREA_BANNER_MS. */
export interface AreaBanner {
  name: string;
  /** `performance.now()` when shown; the HUD may fade by it, and the clear timer matches on it. */
  shownAt: number;
}

/** How long the area name stays on screen before the runtime clears it. */
export const AREA_BANNER_MS = 4000;

export interface LevelUpNotice {
  id: number;
  skill: SkillId;
  level: number;
}

/** How long the tracker stays after the last xp drop. */
export const TRACKER_MS = 15_000;

export interface AppState {
  game: GameState;
  /** The open conversation, mirrored from `game.talk` (null when none). Read it with `currentView`. */
  dialogue: DialogueState | null;
  /** Sprite key (portrait look) of the NPC being talked to; null when no conversation. */
  speakerLook: string | null;
  tab: TabId;
  /** Phone bottom sheet: whether the active panel is expanded. */
  panelOpen: boolean;
  menu: MenuState | null;
  banner: Banner | null;
  /** 3D minimap provider while the 3D world is running; null in 2D mode. Not saved. */
  minimap3d: Minimap3d | null;
  /** All user preferences (persisted separately from the save). Change them with `setPref`. */
  prefs: Preferences;
  /** Alias of `prefs.sound`, kept so older HUD bindings keep working. */
  sound: SoundSettings;
  /** Whether the settings screen is open. */
  settingsOpen: boolean;
  tracker: Tracker | null;
  levelUp: LevelUpNotice | null;
  /** Area name popup; null when none (or when `notifications.areaNames` is off). */
  areaBanner: AreaBanner | null;
  /** Skill whose detail is open in the Skills panel. */
  skillDetail: SkillId | null;
  /** The item chosen with Use (cleared when its slot changes or empties); null when none. */
  useSelection: UseSelection | null;
  /** Bumped when the camera should snap back to following the player. */
  recentre: number;
  /** Quest list for the journal; recomputed only when quests, bag or skills change. */
  questJournal: { entries: QuestJournalEntry[]; questPoints: number };
  /** Finished quests waiting for their popup. */
  questCompleteQueue: QuestCompleteNotice[];
  dismissQuestComplete(): void;
  /** Achievement list + titles; recomputed only when achievements, quests, levels, flags or gear change. */
  achievementsView: AchievementsView;
  /** Unlocked achievements waiting for their popup (FIFO). */
  achievementQueue: AchievementNotice[];
  dismissAchievement(): void;
  /** Wear an earned title (null = none); saved with the achievements slice. */
  selectTitle(title: string | null): void;
  /** Up to 3 next goals, best first. */
  goals: Goal[];
  pinGoal(id: string): void;
  dismissGoal(id: string): void;
  /** Point at a goal target: npc id (world ping), 'quests' or a skill id (opens that tab). */
  focusHint(target: string): void;
  /** Last hint ping (world tile); the scene shows a marker once per id. */
  hintPing: { id: number; x: number; y: number } | null;
  // Intents (they call pure game actions; nothing here runs game logic itself).
  setGame(game: GameState): void;
  walkTo(tile: Tile): void;
  toggleRun(): void;
  interactTree(nodeId: string): void;
  interactSpot(spotId: string): void;
  examineSpot(spotId: string): void;
  /** Walk up to a monster (instance id) and fight it. */
  attackMonster(id: string): void;
  examineMonster(id: string): void;
  /** Bury one bone of this item id from the bag (Prayer xp). */
  buryItem(itemId: string): void;
  /** Switch a prayer on/off; a refusal is also said in chat and returned as `text`. */
  togglePrayer(id: string): { ok: boolean; text?: string };
  /** Replace the active prayers ([] = all off); locked or unaffordable ids are skipped with a chat line. */
  setPrayers(ids: readonly string[]): void;
  /** Wield or wear an inventory item (requirement and bag-space errors go to chat). */
  equipItem(itemId: string): void;
  /** Take the worn item in a slot back into the bag. */
  unequipSlot(slot: EquipmentSlot): void;
  examineTree(nodeId: string): void;
  examineItem(slot: number): void;
  dropSlot(slot: number): void;
  /** Drag-and-drop: swap two inventory slots. */
  swapInventorySlots(a: number, b: number): void;
  /** Pick the item in a slot for "Use X ->"; the next tap on an item, object or NPC uses it there. */
  useItem(slot: number): void;
  /** Use the selected item on a target (tapping the selected item itself cancels), then clear it. */
  useItemOn(target: UseTarget): void;
  cancelUse(): void;
  /** Walk to a ground item and pick it up. */
  takeGroundItem(id: string): void;
  /** Light the logs in an inventory slot (needs a tinderbox). */
  lightSlot(slot: number): void;
  /** Walk beside a fire and cook (default: the first raw item in the bag). */
  cookOnFire(fireId: string, rawId?: string): void;
  examineFire(): void;
  /** Walk beside a facility and use its option (default: the first, e.g. "Bank"). */
  interactFacility(objectId: string, optionId?: string): void;
  examineFacility(objectId: string): void;
  /** Walk into talking reach of an NPC and use its option (default Talk-to; "bank" opens the bank). */
  interactNpc(spawnId: string, optionId?: string): void;
  examineNpc(spawnId: string): void;
  /** Continue a say node, or pick a choice by index. The box closes itself when the dialogue ends. */
  advanceDialogue(choiceIndex?: number): void;
  closeDialogue(): void;
  closeBank(): void;
  /** Open a shop panel by id (Trade option or dialogue); `game.openShopId` holds it. */
  openShop(shopId: string): void;
  closeShop(): void;
  /** Open the furnace/anvil recipe picker (`game.smithingPicker`). */
  openSmithingPicker(objectId: string, group: SmithingGroup): void;
  closeSmithingPicker(): void;
  /** Make a recipe at the open picker's furnace/anvil; quantity null = all. */
  smith(recipeId: string, quantity: number | null): void;
  buyItem(shopId: string, itemId: string, qty: number): void;
  sellItem(shopId: string, itemId: string, qty: number): void;
  /** Escape key: closes the bank (dialogue and settings close themselves in their own panels). */
  escape(): void;
  bankDeposit(slot: number, quantity: number | 'all'): void;
  /** Deposit into a bank tab (tab 0 = main); a locked tab says why in chat. */
  depositToTab(slot: number, quantity: number | 'all', tab: number): void;
  /** Ride a cart from the stop you stand beside to another stop (fee, requirements and teleport). */
  travelTo(fromId: string, destId: string): void;
  bankWithdraw(itemId: string, quantity: number | 'all'): void;
  bankDepositAll(): void;
  say(text: string): void;
  setTab(tab: TabId): void;
  togglePanel(): void;
  openMenu(menu: MenuState): void;
  closeMenu(): void;
  setBanner(banner: Banner | null): void;
  setMinimap3d(provider: Minimap3d | null): void;
  /** Merge a partial update into the preferences; an invalid update changes nothing and says why in chat. */
  setPref(update: DeepPartial<Preferences>): void;
  /** Hands the store the audio system the sound actions drive (called once by the runtime). */
  attachAudio(audio: AudioControl): void;
  setSoundVolume(channel: SoundChannel, volume: number): void;
  toggleMute(): void;
  playTestSound(): void;
  openSettings(): void;
  closeSettings(): void;
  /** Fold a tick's events into HUD notices (tracker, level-up popup). */
  noteEvents(events: AppEvent[]): void;
  /** The one event channel: every event batch passed to noteEvents (tick or action) reaches these listeners. */
  onEvents(cb: (events: AppEvent[]) => void): () => void;
  dismissLevelUp(): void;
  /** Show the area name unless `notifications.areaNames` is off (a missing value counts as on). */
  showAreaBanner(name: string): AreaBanner | null;
  /** Clear the banner, but only if it is still the one shown at `shownAt` (a newer one stays). */
  clearAreaBanner(shownAt: number): void;
  showSkill(skill: SkillId | null): void;
  recentreCamera(): void;
}

export type AppStore = StoreApi<AppState>;

export function createAppStore(
  initial: GameState,
  content: Content = CONTENT,
  prefsStore: PreferencesStore = createPreferencesStore({ storage: createMemoryStorage() }),
): AppStore {
  // Routine chat lines are dropped as they are added while `notifications.gameMessages` is off.
  const act = (fn: (g: GameState) => GameState) => (s: AppState) => ({
    ...joined(s, fn(s.game)),
    menu: null,
  });
  // Actions that emit progress events (bury, prayer toggles) feed quests and achievements like a tick does.
  const settle = (before: GameState, after: GameState, out: AppEvent[]): GameState =>
    feedProgress(before, after, out, content, after.tick);
  const lookOf = (g: GameState): string | null => {
    const inst = g.talk ? content.npcs.get(g.talk.spawnId) : undefined;
    return (inst && getNpcDef(inst.npcId)?.spriteKey) ?? null;
  };
  const journalOf = (g: GameState) => ({
    entries: questJournal(QUESTS, g.quests, questContext(g, content)),
    questPoints: g.quests.questPoints,
  });
  const derived = (g: GameState, prev: GameState | null, cur: AppState | null) => {
    const changed = (k: keyof GameState) => prev === null || g[k] !== prev[k];
    const journalStale =
      changed('quests') || changed('inventory') || changed('progression') || changed('flags');
    const achStale =
      changed('achievements') ||
      changed('quests') ||
      changed('progression') ||
      changed('flags') ||
      changed('equipment');
    const questJournal = journalStale || !cur ? journalOf(g) : cur.questJournal;
    const achievementsView = achStale || !cur ? achievementsViewOf(g) : cur.achievementsView;
    const goalsStale = journalStale || achStale || changed('goals') || !cur;
    return {
      ...(journalStale ? { questJournal } : {}),
      ...(achStale ? { achievementsView } : {}),
      ...(goalsStale ? { goals: goalsOf(g, questJournal.entries, achievementsView) } : {}),
    };
  };
  // Cart stop destinations as a centred context menu; locked stops stay listed, greyed with the reason.
  const travelMenu = (g: GameState, fromId: string): MenuState => ({
    x: typeof window === 'undefined' ? 0 : Math.max(8, Math.round(window.innerWidth / 2) - 130),
    y: typeof window === 'undefined' ? 0 : Math.round(window.innerHeight / 2),
    title: 'Cart travel',
    options: [
      ...travelChoices(g, content, fromId).map((c) => ({
        label: c.name,
        onSelect: () => store.getState().travelTo(fromId, c.destId),
        ...(c.locked === undefined ? {} : { locked: c.locked }),
      })),
      { label: 'Cancel', onSelect: () => undefined },
    ],
  });
  const joined = (s: AppState, next: GameState) => {
    const game = filterNewChat(s.game, next, s.prefs.notifications.gameMessages);
    const sel = s.useSelection;
    const keep = sel !== null && game.inventory.slots[sel.slot]?.itemId === sel.itemId;
    // A cart stop asked for its destinations: show them as the (existing) context menu, then clear the request.
    const ask = game.travel ?? null;
    const cart = ask ? travelMenu(game, ask.fromId) : null;
    return {
      ...(cart ? { menu: cart } : {}),
      ...derived(game, s.game, s),
      game: ask ? { ...game, travel: null } : game,
      dialogue: game.talk?.dialogue ?? null,
      speakerLook: lookOf(game),
      useSelection: keep ? sel : null,
    };
  };
  let noticeId = 0;
  const eventListeners = new Set<(events: AppEvent[]) => void>();
  let audio: AudioControl | null = null;
  const follow =
    (f: (s: AppState) => Partial<AppState>) =>
    (s: AppState): Partial<AppState> => ({ ...f(s), recentre: s.recentre + 1 });
  const store = createStore<AppState>()((set, get) => ({
    game: initial,
    dialogue: initial.talk?.dialogue ?? null,
    speakerLook: lookOf(initial),
    tab: 'inventory',
    panelOpen: true,
    menu: null,
    banner: null,
    minimap3d: null,
    prefs: prefsStore.get(),
    sound: prefsStore.get().sound,
    settingsOpen: false,
    tracker: null,
    levelUp: null,
    areaBanner: null,
    skillDetail: null,
    useSelection: null,
    recentre: 0,
    questJournal: journalOf(initial),
    achievementsView: achievementsViewOf(initial),
    achievementQueue: [],
    goals: goalsOf(initial, journalOf(initial).entries, achievementsViewOf(initial)),
    hintPing: null,
    questCompleteQueue: [],
    dismissQuestComplete: () => set((s) => ({ questCompleteQueue: s.questCompleteQueue.slice(1) })),
    dismissAchievement: () => set((s) => ({ achievementQueue: s.achievementQueue.slice(1) })),
    selectTitle: (title) =>
      set((s) => joined(s, { ...s.game, achievements: selectTitle(s.game.achievements, title) })),
    pinGoal: (id) => set((s) => joined(s, { ...s.game, goals: pinGoal(s.game.goals, id) })),
    dismissGoal: (id) => set((s) => joined(s, { ...s.game, goals: dismissGoal(s.game.goals, id) })),
    focusHint: (target) => {
      const s = get();
      if (target === 'quests') return set({ tab: 'quests', panelOpen: true, menu: null });
      if (isSkillId(target)) return set({ tab: 'skills', panelOpen: true, menu: null });
      const npc = [...content.npcs.values()].find((n) => n.npcId === target);
      if (!npc) return;
      const name = getNpcDef(target)?.name ?? 'them';
      set((c) => ({
        ...joined(c, addChat(s.game, `Look for ${name} here.`)),
        hintPing: { id: (c.hintPing?.id ?? 0) + 1, x: npc.x, y: npc.y },
      }));
    },
    setGame: (game) => set((s) => joined(s, game)),
    toggleRun: () => set((s) => ({ game: { ...s.game, movement: toggleRun(s.game.movement) } })),
    walkTo: (tile) => set(follow(act((g) => walkTo(g, content, tile)))),
    interactSpot: (id) => set(follow(act((g) => interactSpot(g, content, id)))),
    attackMonster: (id) => set(follow(act((g) => attackMonster(g, content, id)))),
    examineMonster: (id) => set(act((g) => examineMonster(g, id))),
    buryItem: (itemId) => {
      const out: AppEvent[] = [];
      set(act((g) => settle(g, buryItem(g, content, itemId, out), out)));
      get().noteEvents(out);
    },
    togglePrayer: (id) => {
      const out: AppEvent[] = [];
      let res: { ok: boolean; text?: string } = { ok: false };
      set(
        act((g) => {
          const r = togglePrayerIntent(g, id, out);
          res = r.text === undefined ? { ok: r.ok } : { ok: r.ok, text: r.text };
          return settle(g, r.state, out);
        }),
      );
      if (out.length > 0) get().noteEvents(out);
      return res;
    },
    setPrayers: (ids) => {
      const out: AppEvent[] = [];
      set(act((g) => settle(g, setPrayersIntent(g, ids, out), out)));
      if (out.length > 0) get().noteEvents(out);
    },
    equipItem: (itemId) => set(act((g) => equipItem(g, content, itemId))),
    unequipSlot: (slot) => set(act((g) => unequipSlot(g, content, slot))),
    examineSpot: (id) => set(act((g) => examineSpot(g, content, id))),
    interactTree: (id) => set(follow(act((g) => interactTree(g, content, id)))),
    examineTree: (id) => set(act((g) => examineTree(g, content, id))),
    examineItem: (slot) => set(act((g) => examineItem(g, content, slot))),
    dropSlot: (slot) => set(act((g) => dropSlot(g, content, slot))),
    swapInventorySlots: (a, b) => set(act((g) => swapInventorySlots(g, a, b))),
    useItem: (slot) => {
      const itemId = get().game.inventory.slots[slot]?.itemId;
      set({ useSelection: itemId ? { slot, itemId } : null, menu: null });
    },
    useItemOn: (target) => {
      const sel = get().useSelection;
      if (!sel) return;
      if (target.kind === 'item' && target.slot === sel.slot) return set({ useSelection: null });
      set((s) => ({
        ...act((g) => useItemOn(g, content, sel.itemId, target))(s),
        useSelection: null,
      }));
    },
    cancelUse: () => set({ useSelection: null }),
    takeGroundItem: (id) => set(follow(act((g) => takeGroundItem(g, content, id)))),
    lightSlot: (slot) => set(act((g) => lightSlot(g, content, slot))),
    cookOnFire: (id, raw) => set(follow(act((g) => cookOnFire(g, content, id, raw)))),
    examineFire: () => set(act((g) => examineFire(g))),
    interactFacility: (id, opt) => set(follow(act((g) => interactFacility(g, content, id, opt)))),
    examineFacility: (id) => set(act((g) => examineFacility(g, content, id))),
    interactNpc: (id, opt) => set(follow(act((g) => interactNpc(g, content, id, opt)))),
    examineNpc: (id) => set(act((g) => examineNpc(g, content, id))),
    advanceDialogue: (i) => {
      const out: AppEvent[] = [];
      set(act((g) => advanceTalk(g, content, i, out)));
      if (out.length > 0) get().noteEvents(out);
    },
    closeDialogue: () => set(act((g) => closeTalk(g))),
    closeBank: () => set(act((g) => closeBank(g))),
    openShop: (id) => set(act((g) => openShop(g, id))),
    closeShop: () => set(act((g) => closeShop(g))),
    openSmithingPicker: (id, group) => set(act((g) => openSmithingPicker(g, id, group))),
    closeSmithingPicker: () => set(act((g) => closeSmithingPicker(g))),
    smith: (id, q) => set(act((g) => smith(g, content, id, q))),
    buyItem: (shop, id, q) => {
      const out: AppEvent[] = [];
      set(act((g) => buyItem(g, content, shop, id, q, out)));
      get().noteEvents(out);
    },
    sellItem: (shop, id, q) => {
      const out: AppEvent[] = [];
      set(act((g) => sellItem(g, content, shop, id, q, out)));
      get().noteEvents(out);
    },
    escape: () => {
      if (get().game.bankOpen) get().closeBank();
      if (get().game.openShopId) get().closeShop();
      if (get().game.smithingPicker) get().closeSmithingPicker();
    },
    bankDeposit: (slot, q) => set(act((g) => bankDeposit(g, content, slot, q))),
    depositToTab: (slot, q, tab) => set(act((g) => bankDepositToTab(g, content, slot, q, tab))),
    travelTo: (fromId, destId) => {
      const out: AppEvent[] = [];
      set(act((g) => travelTo(g, content, fromId, destId, out)));
      if (out.length > 0) get().noteEvents(out);
    },
    bankWithdraw: (id, q) => set(act((g) => bankWithdraw(g, content, id, q))),
    bankDepositAll: () => set(act((g) => bankDepositAll(g, content))),
    say: (text) => set(act((g) => addChat(g, text))),
    setTab: (tab) =>
      set((s) => ({ tab, panelOpen: s.tab === tab ? !s.panelOpen : true, menu: null })),
    togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
    openMenu: (menu) => set({ menu }),
    closeMenu: () => set({ menu: null }),
    setBanner: (banner) => set({ banner }),
    setMinimap3d: (minimap3d) => set({ minimap3d }),
    setPref: (update) => {
      const r = prefsStore.set(update);
      if (!r.ok) {
        set((s) => ({
          game: addImportantChat(s.game, `Could not change that setting: ${r.error}`),
        }));
      }
    },
    attachAudio: (a) => {
      audio = a;
    },
    setSoundVolume: (channel, volume) =>
      get().setPref({ sound: { volumes: { [channel]: clampVolume(volume) } } }),
    toggleMute: () => get().setPref({ sound: { muted: !get().sound.muted } }),
    playTestSound: () => audio?.play('logGained'),
    openSettings: () => set({ settingsOpen: true, menu: null }),
    closeSettings: () => set({ settingsOpen: false }),
    onEvents: (cb) => {
      eventListeners.add(cb);
      return () => eventListeners.delete(cb);
    },
    noteEvents: (events) => {
      eventListeners.forEach((l) => l(events));
      let tracker = get().tracker;
      let levelUp = get().levelUp;
      const popups = get().prefs.notifications.levelUpPopup;
      for (const e of events) {
        if (e.type === 'xpGranted' && isSkillId(e.skill)) {
          tracker = { skill: e.skill, untilMs: get().game.meta.playTimeMs + TRACKER_MS };
        } else if (e.type === 'levelUp' && popups) {
          levelUp = { id: ++noticeId, skill: e.skill, level: e.level };
        }
      }
      const done = events.filter((e) => e.type === 'questCompleted');
      if (done.length > 0) {
        const added = done.map((e) => {
          const q = e as unknown as { questId: string; reward: QuestReward };
          const def = QUESTS.find((d) => d.id === q.questId);
          return {
            id: ++noticeId,
            questId: q.questId,
            name: def?.name ?? q.questId,
            questPoints: def?.questPoints ?? 0,
            reward: q.reward,
          };
        });
        set((s) => ({ questCompleteQueue: [...s.questCompleteQueue, ...added] }));
      }
      const unlocked = events.filter((e) => e.type === 'achievementUnlocked');
      if (unlocked.length > 0) {
        const added = unlocked.map((e): AchievementNotice => {
          const a = e as unknown as { id: string; reward?: AchievementNotice['reward'] };
          return {
            id: ++noticeId,
            achievementId: a.id,
            name: ACHIEVEMENT_DEFS.find((d) => d.id === a.id)?.name ?? a.id,
            ...(a.reward ? { reward: a.reward } : {}),
          };
        });
        set((s) => ({ achievementQueue: [...s.achievementQueue, ...added] }));
      }
      if (tracker !== get().tracker || levelUp !== get().levelUp) set({ tracker, levelUp });
    },
    dismissLevelUp: () => set({ levelUp: null }),
    showAreaBanner: (name) => {
      if (get().prefs.notifications.areaNames === false) return null;
      const areaBanner = { name, shownAt: performance.now() };
      set({ areaBanner });
      return areaBanner;
    },
    clearAreaBanner: (shownAt) =>
      set((s) => (s.areaBanner?.shownAt === shownAt ? { areaBanner: null } : {})),
    showSkill: (skillDetail) => set({ skillDetail }),
    recentreCamera: () => set((s) => ({ recentre: s.recentre + 1 })),
  }));
  // Preferences are the source of truth: mirror them into the store and push the sound changes on.
  prefsStore.subscribe((prefs) => {
    const prev = store.getState().prefs;
    store.setState((s) => ({
      prefs,
      sound: prefs.sound,
      levelUp: prefs.notifications.levelUpPopup ? s.levelUp : null,
    }));
    if (!audio) return;
    if (prefs.sound.muted !== prev.sound.muted) audio.setMuted(prefs.sound.muted);
    for (const c of SOUND_CHANNELS) {
      if (prefs.sound.volumes[c] !== prev.sound.volumes[c])
        applyChannel(audio, c, prefs.sound.volumes[c]);
    }
  });
  return store;
}
