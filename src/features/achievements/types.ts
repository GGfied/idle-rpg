import type { GameEvent } from '@core/contracts';

export type AchievementCategory = 'skills' | 'combat' | 'quests' | 'exploration' | 'misc';
export type AchievementTier = 'easy' | 'medium' | 'hard';

/** Matches a normalized app event by type and exact payload fields. */
export interface EventMatch {
  type: string;
  where?: Record<string, string | number | boolean>;
  /** Payload field holding the amount to add (default: 1 per event). */
  amountKey?: string;
}

export type AchievementCondition =
  | { kind: 'count'; event: EventMatch; target: number }
  | { kind: 'skillLevel'; skill: string; level: number }
  | { kind: 'totalLevel'; level: number }
  | { kind: 'questPoints'; points: number }
  | { kind: 'questComplete'; questId: string }
  | { kind: 'flag'; flag: string };

export interface AchievementReward {
  coins?: number;
  xp?: { skill: string; amount: number }[];
  items?: { id: string; qty: number }[];
  title?: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  condition: AchievementCondition;
  reward?: AchievementReward;
  /** Shown as "???" until done. */
  secret?: boolean;
}

export interface AchievementProgress {
  progress: number;
  done: boolean;
  doneTick?: number;
}

export interface AchievementsState {
  byId: Record<string, AchievementProgress>;
  titles: string[];
  selectedTitle: string | null;
}

/** Read-only game facts supplied by the app (the module never imports other features). */
export interface AchievementCtx {
  tick?: number;
  skillLevel(skill: string): number;
  totalLevel(): number;
  questPoints(): number;
  questDone(questId: string): boolean;
  flag(flag: string): boolean;
}

export interface AchievementUnlocked {
  type: 'achievementUnlocked';
  id: string;
  reward: AchievementReward | undefined;
}
export type AchievementEvent = AchievementUnlocked;

export interface AchievementEntry {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  done: boolean;
  secret: boolean;
  progress: number;
  target: number;
  /** "37/100", or "Requires Woodcutting 15 (you: 5)" style text for state goals. */
  progressText: string;
  percent: number;
  reward?: AchievementReward;
}

export interface AchievementGroup {
  category: AchievementCategory;
  entries: AchievementEntry[];
  done: number;
  total: number;
}

export interface AchievementList {
  groups: AchievementGroup[];
  done: number;
  total: number;
  /** "12/30 complete" */
  totalText: string;
}

export type { GameEvent };
