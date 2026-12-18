export type GoalKind = 'quest' | 'skill' | 'achievement' | 'unlock';

/** What the HUD highlights or the minimap points at: an npc id, object kind, location id or panel tab. */
export interface Goal {
  id: string;
  kind: GoalKind;
  title: string;
  detail: string;
  progress?: { current: number; target: number };
  hintTarget?: string;
}

export interface ActiveQuestCtx {
  questId: string;
  name: string;
  stepText: string;
  progress?: { current: number; target: number };
  /** Npc (or location) to head to for this step. */
  hintTarget?: string;
}
export interface AvailableQuestCtx {
  questId: string;
  name: string;
  /** True for tutorial quests: they outrank other not-started quests. */
  tutorial?: boolean;
  giverNpcId: string;
  giverName?: string;
}
export interface AchievementCtx {
  achievementId: string;
  name: string;
  current: number;
  target: number;
}
export interface SkillUnlockCtx {
  skill: string;
  /** Level needed. */
  level: number;
  /** Player's current level in that skill. */
  have: number;
  label: string;
}
export interface QpUnlockCtx {
  unlockId: string;
  label: string;
  needQp: number;
  haveQp: number;
}

/** Everything the app supplies; the module never reads another feature. */
export interface GoalContext {
  activeQuests: readonly ActiveQuestCtx[];
  availableQuests: readonly AvailableQuestCtx[];
  achievements: readonly AchievementCtx[];
  skillUnlocks: readonly SkillUnlockCtx[];
  qpUnlocks: readonly QpUnlockCtx[];
  /** Fallback when nothing else applies, e.g. { id: 'village_guide', name: 'Village Guide' }. */
  starterNpc: { id: string; name: string };
}

export interface GoalOptions {
  /** Max goals returned, 1..3 (default 3). */
  limit?: number;
  state?: GoalsState;
}

export interface GoalsState {
  pinned?: string;
  dismissed: string[];
}
