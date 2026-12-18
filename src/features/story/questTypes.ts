import type { GameEvent, Requirement, RequirementResult } from '@core/contracts';

export type QuestDifficulty = 'novice' | 'intermediate' | 'experienced';

/** Payload fields an event must equal for a step to count it, e.g. { target: 'giant_rat' }. */
export type EventMatch = Readonly<Record<string, string | number | boolean>>;

/** Step completion condition as data. */
export type StepCondition =
  | { kind: 'event'; type: string; where?: EventMatch; count: number }
  | { kind: 'hasItem'; item: string; qty: number }
  /** Counted from a `npcTalkedTo` event ({ npc }) the app emits when a dialogue opens. */
  | { kind: 'talkedTo'; npc: string }
  | { kind: 'flag'; flag: string }
  | { kind: 'skillLevel'; skill: string; level: number };

export interface QuestStepDef {
  id: string;
  /** Journal text while this step is active. */
  journal: string;
  condition: StepCondition;
}

export interface QuestReward {
  xp?: Record<string, number>;
  /** Wallet coins; the app routes to economy. Never an item. */
  coins?: number;
  items?: { itemId: string; count: number }[];
  questPoints?: number;
  flags?: string[];
  /** Unlock ids (areas, prayers, ...) the app interprets. */
  unlocks?: string[];
}

export interface QuestDef {
  id: string;
  name: string;
  description: string;
  difficulty: QuestDifficulty;
  /** True for the skill tutorial quests; the goals tracker ranks them first. */
  tutorial?: boolean;
  questPoints: number;
  /** Locked quests stay visible with the requirement text. */
  requirements: Requirement[];
  startNpc: string;
  startDialogue: string;
  steps: QuestStepDef[];
  reward: QuestReward;
}

export type QuestStatus = 'notStarted' | 'inProgress' | 'complete';

export interface QuestProgress {
  status: QuestStatus;
  /** Index into def.steps while inProgress. */
  step: number;
  /** Event/talk counts keyed by step id. */
  counters: Record<string, number>;
}

export interface QuestsState {
  quests: Record<string, QuestProgress>;
  questPoints: number;
}

/** Narrow read-only view of the game for step conditions and requirements. */
export interface QuestContext {
  itemCount(itemId: string): number;
  skillLevel(skillId: string): number;
  flag(flagId: string): boolean;
  /** Core's evaluateRequirement bound to the game state. */
  evaluate(req: Requirement): RequirementResult;
}

export type QuestEvent =
  | { type: 'questStarted'; questId: string }
  | { type: 'questStepCompleted'; questId: string; stepId: string; step: number }
  | { type: 'questCompleted'; questId: string; reward: QuestReward };

export type InputEvent = GameEvent & Record<string, unknown>;

export interface QuestJournalEntry {
  id: string;
  name: string;
  description: string;
  difficulty: QuestDifficulty;
  questPoints: number;
  status: QuestStatus | 'locked';
  /** Active step text; empty unless in progress. */
  stepText: string;
  /** "Step 2 of 4"; empty unless in progress. */
  progressText: string;
  /** Unmet requirement texts (locked quests). */
  requirementTexts: string[];
}
