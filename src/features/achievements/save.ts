import { defaultAchievements } from './logic';
import type { AchievementProgress, AchievementsState } from './types';

const MAX_PROGRESS = 1_000_000_000;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const serializeAchievements = (s: AchievementsState): AchievementsState => ({
  byId: Object.fromEntries(Object.entries(s.byId).map(([k, v]) => [k, { ...v }])),
  titles: [...s.titles],
  selectedTitle: s.selectedTitle,
});

/** Untrusted-save validation: bad shapes fall back to defaults, bad entries are dropped. */
export function deserializeAchievements(raw: unknown): AchievementsState {
  const out = defaultAchievements();
  if (!isObj(raw)) return out;
  if (isObj(raw.byId)) {
    for (const [id, v] of Object.entries(raw.byId)) {
      if (!/^[a-z][a-z0-9_]*$/.test(id) || !isObj(v)) continue;
      const p = v.progress;
      if (typeof p !== 'number' || !Number.isFinite(p) || p < 0) continue;
      const e: AchievementProgress = {
        progress: Math.min(Math.floor(p), MAX_PROGRESS),
        done: v.done === true,
      };
      if (e.done && typeof v.doneTick === 'number' && Number.isFinite(v.doneTick))
        e.doneTick = Math.floor(v.doneTick);
      out.byId[id] = e;
    }
  }
  if (Array.isArray(raw.titles)) {
    out.titles = [
      ...new Set(
        raw.titles.filter(
          (t): t is string => typeof t === 'string' && t.length > 0 && t.length <= 40,
        ),
      ),
    ];
  }
  if (typeof raw.selectedTitle === 'string' && out.titles.includes(raw.selectedTitle))
    out.selectedTitle = raw.selectedTitle;
  return out;
}
