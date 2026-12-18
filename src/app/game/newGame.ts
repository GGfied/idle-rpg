import { createEquipment } from '@core/equipment';
import { addItem, createBank, createInventory } from '@core/inventory';
import type { InventoryState } from '@core/inventory';
import { emptyGroundItems } from '@core/items';
import { createProgressionState, getLevel } from '@core/progression';
import { createGatheringState } from '@core/skills';
import { createFishingState } from '@features/skills/fishing';
import { createCookingState } from '@features/skills/cooking';
import { createSmithingState } from '@features/skills/smithing';
import { applyStarterKits } from '@app/game/starterKits';
import { COMBAT_SESSION_DEFAULT, createPlayerHp } from '@features/combat';
import { SHOPS, defaultShops, defaultWallet } from '@features/economy';
import { emptyMonstersState } from '@features/monsters';
import { createQuests } from '@features/story';
import { defaultAchievements } from '@features/achievements';
import { defaultGoalsState } from '@features/tutorial';
import { createMovementState } from '@features/movement';
import { createActivePrayers, createBuryState, createPrayerPoints } from '@features/skills/prayer';
import { STARTING_ITEMS } from '@features/skills/woodcutting';
import { syncAchievements } from '@app/game/progress';
import type { Content } from '@app/registry';
import type { GameState, SavedGame } from '@app/game/types';

function startingInventory(content: Content): InventoryState {
  let inv = createInventory();
  for (const s of STARTING_ITEMS) {
    const r = addItem(inv, content.items, s.itemId, s.quantity);
    if (r.ok) inv = r.value;
  }
  return inv;
}

/** Fresh game: starting items, level 1 skills, standing at the spawn tile. */
export function newGame(content: Content): GameState {
  const progression = createProgressionState();
  return applyStarterKits(baseGame(content, progression), content);
}

function baseGame(content: Content, progression: GameState['progression']): GameState {
  return {
    inventory: startingInventory(content),
    bank: createBank(),
    progression,
    hp: createPlayerHp(getLevel(progression, 'hitpoints')),
    prayer: createPrayerPoints(getLevel(progression, 'prayer')),
    combat: COMBAT_SESSION_DEFAULT,
    monsters: { ...emptyMonstersState(), tick: 0 },
    equipment: createEquipment(),
    shops: defaultShops(SHOPS),
    wallet: defaultWallet(),
    quests: createQuests(),
    achievements: defaultAchievements(),
    goals: defaultGoalsState(),
    flags: [],
    activePrayers: createActivePrayers(),
    bury: createBuryState(),
    movement: createMovementState(content.spawn),
    gathering: createGatheringState(),
    fishing: createFishingState(),
    pendingFishing: null,
    firemaking: { fires: [], nextId: 1, lighting: null },
    cooking: createCookingState(),
    pendingCook: null,
    smithing: createSmithingState(),
    smithingPicker: null,
    pendingInteraction: null,
    pendingFacility: null,
    pendingNpc: null,
    ground: emptyGroundItems(),
    pendingGround: null,
    tick: 0,
    talk: null,
    bankOpen: false,
    openShopId: null,
    bankMode: 'full',
    chat: [],
    meta: { playTimeMs: 0 },
  };
}

/** Resume from a save. Everything not saved (path, gather session, node state) starts empty. */
export function fromSave(saved: SavedGame, content: Content): GameState {
  // Achievements re-check once so state goals met before this build (levels, quests) unlock on load.
  const game = applyStarterKits({ ...newGame(content), ...saved }, content);
  return syncAchievements(game, content, [], [], 0);
}
