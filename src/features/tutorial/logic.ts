import { GOAL_RULES, MAX_GOALS, MAX_SKILL_LEVELS_AWAY, MIN_ACHIEVEMENT_FRACTION } from './data';
import type { Goal, GoalContext, GoalOptions, GoalsState } from './types';

interface Ranked {
  rank: number;
  /** Within a rank: smaller sorts first (e.g. closest to done). */
  sub: number;
  goal: Goal;
}

function candidates(ctx: GoalContext): Ranked[] {
  const out: Ranked[] = [];
  for (const q of ctx.activeQuests) {
    out.push({
      rank: GOAL_RULES.quest.rank,
      sub: 0,
      goal: {
        id: `quest:${q.questId}`,
        kind: 'quest',
        title: q.name,
        detail: q.stepText,
        progress: q.progress,
        hintTarget: q.hintTarget,
      },
    });
  }
  for (const q of ctx.availableQuests) {
    out.push({
      rank: q.tutorial ? GOAL_RULES.tutorialQuest.rank : GOAL_RULES.tutorialQuest.rank + 0.5,
      sub: 0,
      goal: {
        id: `quest:${q.questId}`,
        kind: 'quest',
        title: `Start: ${q.name}`,
        detail: `Talk to ${q.giverName ?? q.giverNpcId}.`,
        hintTarget: q.giverNpcId,
      },
    });
  }
  for (const a of ctx.achievements) {
    if (a.target <= 0 || a.current >= a.target) continue;
    const f = a.current / a.target;
    if (f < MIN_ACHIEVEMENT_FRACTION) continue;
    out.push({
      rank: GOAL_RULES.achievement.rank,
      sub: -f,
      goal: {
        id: `achievement:${a.achievementId}`,
        kind: 'achievement',
        title: a.name,
        detail: `${a.current} / ${a.target}`,
        progress: { current: a.current, target: a.target },
      },
    });
  }
  for (const s of ctx.skillUnlocks) {
    const away = s.level - s.have;
    if (away <= 0 || away > MAX_SKILL_LEVELS_AWAY) continue;
    out.push({
      rank: GOAL_RULES.skill.rank,
      sub: away,
      goal: {
        id: `skill:${s.skill}:${s.level}`,
        kind: 'skill',
        title: `${s.skill} ${s.level}: ${s.label}`,
        detail: `${away} more level${away === 1 ? '' : 's'} to go (you: ${s.have}).`,
        progress: { current: s.have, target: s.level },
        hintTarget: s.skill,
      },
    });
  }
  for (const u of ctx.qpUnlocks) {
    if (u.haveQp >= u.needQp) continue;
    out.push({
      rank: GOAL_RULES.unlock.rank,
      sub: u.needQp - u.haveQp,
      goal: {
        id: `unlock:${u.unlockId}`,
        kind: 'unlock',
        title: u.label,
        detail: `Needs ${u.needQp} quest points (you: ${u.haveQp}).`,
        progress: { current: u.haveQp, target: u.needQp },
        hintTarget: 'quests',
      },
    });
  }
  return out;
}

/** Top goals to suggest, best first. Pure and stable: ties keep the context's order. */
export function nextGoals(ctx: GoalContext, opts: GoalOptions = {}): Goal[] {
  const limit = Math.max(1, Math.min(MAX_GOALS, Math.floor(opts.limit ?? MAX_GOALS)));
  const state = opts.state;
  const hidden = new Set(state?.dismissed ?? []);
  const seen = new Set<string>();
  const ranked = candidates(ctx)
    .map((c, i) => ({ c, i }))
    .sort((a, b) => a.c.rank - b.c.rank || a.c.sub - b.c.sub || a.i - b.i)
    .map((x) => x.c.goal)
    .filter((g) => {
      if (hidden.has(g.id) || seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });
  if (state?.pinned) {
    const at = ranked.findIndex((g) => g.id === state.pinned);
    if (at > 0) ranked.unshift(...ranked.splice(at, 1));
  }
  if (ranked.length === 0) {
    return [
      {
        id: `starter:${ctx.starterNpc.id}`,
        kind: 'quest',
        title: `Talk to the ${ctx.starterNpc.name}`,
        detail: 'A friendly chat is a good way to start.',
        hintTarget: ctx.starterNpc.id,
      },
    ];
  }
  return ranked.slice(0, limit);
}

export const defaultGoalsState = (): GoalsState => ({ dismissed: [] });

export const pinGoal = (s: GoalsState, id: string): GoalsState => ({
  pinned: id,
  dismissed: s.dismissed.filter((d) => d !== id),
});
export const unpinGoal = (s: GoalsState): GoalsState => ({ dismissed: s.dismissed });
export const dismissGoal = (s: GoalsState, id: string): GoalsState => ({
  ...(s.pinned && s.pinned !== id ? { pinned: s.pinned } : {}),
  dismissed: s.dismissed.includes(id) ? s.dismissed : [...s.dismissed, id],
});
/** Brings every dismissed goal back. */
export const resetDismissed = (s: GoalsState): GoalsState => ({
  ...(s.pinned ? { pinned: s.pinned } : {}),
  dismissed: [],
});
