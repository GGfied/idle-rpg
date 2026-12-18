import { GOALS_SAVE_KEY, MAX_DISMISSED } from './data';
import { defaultGoalsState } from './logic';
import type { GoalsState } from './types';

export { GOALS_SAVE_KEY };

export const serializeGoals = (s: GoalsState): GoalsState => ({
  ...(s.pinned ? { pinned: s.pinned } : {}),
  dismissed: [...s.dismissed],
});

/** Untrusted input: anything malformed falls back to the default; never throws. */
export function deserializeGoals(raw: unknown): GoalsState {
  if (typeof raw !== 'object' || raw === null) return defaultGoalsState();
  const { pinned, dismissed } = raw as { pinned?: unknown; dismissed?: unknown };
  const list = Array.isArray(dismissed)
    ? [
        ...new Set(dismissed.filter((d): d is string => typeof d === 'string' && d.length < 80)),
      ].slice(0, MAX_DISMISSED)
    : [];
  return typeof pinned === 'string' && pinned.length < 80
    ? { pinned, dismissed: list }
    : { dismissed: list };
}
