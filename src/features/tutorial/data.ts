import type { GoalKind } from './types';

/** Priority rules as data: lower rank first. */
export const GOAL_RULES: Record<GoalKind | 'tutorialQuest', { rank: number }> = {
  quest: { rank: 0 },
  tutorialQuest: { rank: 1 },
  achievement: { rank: 2 },
  skill: { rank: 3 },
  unlock: { rank: 4 },
};

export const MIN_ACHIEVEMENT_FRACTION = 0.7;
export const MAX_SKILL_LEVELS_AWAY = 2;
export const MAX_GOALS = 3;
export const GOALS_SAVE_KEY = 'goals';
export const MAX_DISMISSED = 200;
