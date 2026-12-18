import type { GroundItemsState } from '@core/items';
import type { EquipmentState } from '@core/equipment';
import type { BankState, InventoryState } from '@core/inventory';
import type { ProgressionState } from '@core/progression';
import type { GatheringState } from '@core/skills';
import type { AchievementsState } from '@features/achievements';
import type { GoalsState } from '@features/tutorial';
import type { DialogueState, QuestsState } from '@features/story';
import type { CombatSession, PlayerHpState } from '@features/combat';
import type { MonstersState } from '@features/monsters';
import type { ShopsState, WalletState } from '@features/economy';
import type { MovementState } from '@features/movement';
import type { ActivePrayersState, BuryState, PrayerPointsState } from '@features/skills/prayer';
import type { FishingState } from '@features/skills/fishing';
import type { CookingState } from '@features/skills/cooking';
import type { FireState } from '@features/facilities';
import type { SmithingState } from '@features/skills/smithing';

export interface ChatLine {
  /** Increasing id, so React keys stay stable while old lines scroll off. */
  id: number;
  text: string;
  /** Error, warning or level-up: kept when game messages are switched off (see game/chat.ts). */
  important?: true;
  /** Fight lines (start, dealt, received); the HUD can colour or filter them. */
  kind?: 'combat';
}

export interface MetaState {
  playTimeMs: number;
  /** One-time grants already applied (ids); absent in older saves. */
  grants?: string[];
}

/** A facility option the player has chosen and is walking to. */
export interface PendingFacility {
  kind: string;
  objectId: string;
  optionId: string;
}

/** A "light logs" action in progress on the player's tile (not saved). */
export interface LightingState {
  logsId: string;
  /** Where the fire will be (the tile the player stood on when they started). */
  tile: { x: number; y: number };
  ticksLeft: number;
  /** Whether `fireLightStarted` has been emitted yet. */
  announced: boolean;
}

/** Transient fires and the lighting action (not saved: a reload clears them). */
export interface FiremakingState {
  fires: FireState[];
  nextId: number;
  lighting: LightingState | null;
}

/** Monsters plus the last tick seen, so the save slice can store respawn timers as ticks left. */
export type GameMonsters = MonstersState & { tick: number };

/** The whole game, joined from every feature's slice. Plain data. */
export interface GameState {
  inventory: InventoryState;
  bank: BankState;
  hp: PlayerHpState;
  prayer: PrayerPointsState;
  progression: ProgressionState;
  /** Melee fight: target, swing timers, monsters fighting the player (hp lives in `hp`). */
  combat: CombatSession;
  /** Live monsters (saved: only which slots are dead and for how long). */
  monsters: GameMonsters;
  /** Worn gear: one item id (or null) per slot. */
  equipment: EquipmentState;
  /** Shop stock counts + restock clock (saved). */
  shops: ShopsState;
  /** Coins balance (never an item). */
  wallet: WalletState;
  /** Quest progress and quest points (saved). */
  quests: QuestsState;
  /** Achievement progress, unlocked ids and titles (saved). */
  achievements: AchievementsState;
  /** Goals tracker pin and dismissed ids (saved). */
  goals: GoalsState;
  /** Story flags set by dialogue, quest rewards and unlocks (saved). */
  flags: readonly string[];
  /** Prayers switched on (not saved: a reload starts with none). */
  activePrayers: ActivePrayersState;
  /** Bone-burying cooldown (not saved). */
  bury: BuryState;
  movement: MovementState;
  gathering: GatheringState;
  /** Fishing session + spot positions (not saved: spots are re-seeded on load). */
  fishing: FishingState;
  /** The fishing spot the player is walking to (not saved). */
  pendingFishing: { spotId: string } | null;
  /** Fires on the ground + the lighting action (not saved). */
  firemaking: FiremakingState;
  /** Cooking session on a fire (not saved). */
  cooking: CookingState;
  /** Smithing/smelting session at a furnace or anvil (not saved). */
  smithing: SmithingState;
  /** The open furnace/anvil recipe picker (not saved; walking away closes it). */
  smithingPicker: { objectId: string; group: 'furnace' | 'anvil' } | null;
  /** The fire the player is walking to so they can cook (rawId absent = first cookable item). */
  pendingCook: { fireId: string; rawId?: string } | null;
  /** The tree the player is walking to so they can chop it. */
  pendingInteraction: { nodeId: string } | null;
  /** The facility (bank booth, ...) the player is walking to; its option's intent runs on arrival. */
  pendingFacility: PendingFacility | null;
  /** The NPC option the player is walking to; its intent (talk, bank) runs on arrival. */
  pendingNpc: { spawnId: string; optionId: string } | null;
  /** The open conversation (not saved). `spawnId` is who is talking, for the reach check. */
  talk: { spawnId: string; dialogue: DialogueState } | null;
  /** Items lying on the ground (not saved: a reload clears them, they also despawn on a tick timer). */
  ground: GroundItemsState;
  /** The ground item the player is walking to take (not saved). */
  pendingGround: { id: string } | null;
  /** Latest game tick number, so intents can stamp drops (not saved). */
  tick: number;
  /** A cart stop asked for its destination list; the store turns it into a menu and clears it (not saved). */
  travel?: { fromId: string } | null;
  /** Whether the bank panel is open (not saved). */
  bankOpen: boolean;
  /** Id of the shop panel that is open, or null (not saved). */
  openShopId: string | null;
  /** Which bank UI is open: the full bank, or a deposit chest that only accepts deposits (not saved). */
  bankMode: 'full' | 'depositOnly';
  chat: ChatLine[];
  meta: MetaState;
}

/** The save slices (what survives a reload). */
export type SavedGame = Pick<
  GameState,
  | 'inventory'
  | 'bank'
  | 'hp'
  | 'prayer'
  | 'progression'
  | 'movement'
  | 'meta'
  | 'combat'
  | 'monsters'
  | 'equipment'
  | 'shops'
  | 'wallet'
  | 'quests'
  | 'achievements'
  | 'goals'
  | 'flags'
>;
