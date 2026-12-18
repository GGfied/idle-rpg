import type {
  AchievementCondition,
  AchievementCtx,
  AchievementDef,
  AchievementEvent,
  AchievementProgress,
  AchievementsState,
  EventMatch,
  GameEvent,
} from './types';

export const ACHIEVEMENTS_SAVE_KEY = 'achievements';

export const defaultAchievements = (): AchievementsState => ({
  byId: {},
  titles: [],
  selectedTitle: null,
});

export function conditionTarget(c: AchievementCondition): number {
  switch (c.kind) {
    case 'count':
      return c.target;
    case 'skillLevel':
    case 'totalLevel':
      return c.level;
    case 'questPoints':
      return c.points;
    default:
      return 1;
  }
}

/** Current value of a state-based condition (count goals return null: they use stored progress). */
export function stateValue(c: AchievementCondition, ctx: AchievementCtx): number | null {
  switch (c.kind) {
    case 'count':
      return null;
    case 'skillLevel':
      return ctx.skillLevel(c.skill);
    case 'totalLevel':
      return ctx.totalLevel();
    case 'questPoints':
      return ctx.questPoints();
    case 'questComplete':
      return ctx.questDone(c.questId) ? 1 : 0;
    case 'flag':
      return ctx.flag(c.flag) ? 1 : 0;
  }
}

function matchAmount(m: EventMatch, e: GameEvent): number {
  if (e.type !== m.type) return 0;
  const rec = e as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(m.where ?? {})) if (rec[k] !== v) return 0;
  if (!m.amountKey) return 1;
  const n = rec[m.amountKey];
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * Pure: feed events, re-check state conditions, unlock each achievement once.
 * Emits `achievementUnlocked { id, reward }`. Counts are capped at the target.
 */
export function applyEvents(
  defs: readonly AchievementDef[],
  state: AchievementsState,
  events: readonly GameEvent[],
  ctx: AchievementCtx,
): { state: AchievementsState; events: AchievementEvent[] } {
  const byId = { ...state.byId };
  const titles = [...state.titles];
  const out: AchievementEvent[] = [];
  for (const def of defs) {
    const prev: AchievementProgress = byId[def.id] ?? { progress: 0, done: false };
    if (prev.done) continue;
    const c = def.condition;
    const target = conditionTarget(c);
    let progress = prev.progress;
    if (c.kind === 'count') {
      for (const e of events) progress += matchAmount(c.event, e);
    } else {
      progress = stateValue(c, ctx) ?? 0;
    }
    progress = Math.min(progress, target);
    const done = progress >= target;
    if (progress === prev.progress && !done) continue;
    byId[def.id] = done ? { progress, done, doneTick: ctx.tick } : { progress, done };
    if (done) {
      const t = def.reward?.title;
      if (t && !titles.includes(t)) titles.push(t);
      out.push({ type: 'achievementUnlocked', id: def.id, reward: def.reward });
    }
  }
  if (
    out.length === 0 &&
    Object.keys(byId).length === Object.keys(state.byId).length &&
    sameProgress(byId, state.byId)
  ) {
    return { state, events: [] };
  }
  return { state: { ...state, byId, titles }, events: out };
}

function sameProgress(a: AchievementsState['byId'], b: AchievementsState['byId']): boolean {
  return Object.keys(a).every((k) => a[k] === b[k]);
}

/** Select an unlocked title (or null to clear). Returns the same state if not unlocked. */
export function selectTitle(state: AchievementsState, title: string | null): AchievementsState {
  if (title !== null && !state.titles.includes(title)) return state;
  return { ...state, selectedTitle: title };
}
