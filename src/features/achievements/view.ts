import { conditionTarget, stateValue } from './logic';
import type {
  AchievementCategory,
  AchievementCtx,
  AchievementDef,
  AchievementEntry,
  AchievementGroup,
  AchievementList,
  AchievementsState,
} from './types';

const CATEGORY_ORDER: AchievementCategory[] = ['skills', 'combat', 'quests', 'exploration', 'misc'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function requirementText(def: AchievementDef, current: number, target: number): string {
  const c = def.condition;
  switch (c.kind) {
    case 'skillLevel':
      return `Requires ${cap(c.skill)} ${target} (you: ${current})`;
    case 'totalLevel':
      return `Requires total level ${target} (you: ${current})`;
    case 'questPoints':
      return `Requires ${target} quest points (you: ${current})`;
    default:
      return `${current}/${target}`;
  }
}

export function achievementList(
  defs: readonly AchievementDef[],
  state: AchievementsState,
  ctx: AchievementCtx,
): AchievementList {
  const entries: AchievementEntry[] = defs.map((def) => {
    const saved = state.byId[def.id];
    const done = saved?.done === true;
    const target = conditionTarget(def.condition);
    const live = stateValue(def.condition, ctx);
    const progress = done ? target : Math.min(live ?? saved?.progress ?? 0, target);
    const hide = def.secret === true && !done;
    return {
      id: def.id,
      name: hide ? '???' : def.name,
      description: hide ? '???' : def.description,
      category: def.category,
      tier: def.tier,
      done,
      secret: hide,
      progress: hide ? 0 : progress,
      target,
      progressText: hide ? '???' : requirementText(def, progress, target),
      percent: hide ? 0 : Math.floor((progress / target) * 100),
      reward: hide ? undefined : def.reward,
    };
  });
  const groups: AchievementGroup[] = CATEGORY_ORDER.map((category) => {
    const list = entries.filter((e) => e.category === category);
    return { category, entries: list, done: list.filter((e) => e.done).length, total: list.length };
  }).filter((g) => g.total > 0);
  const done = entries.filter((e) => e.done).length;
  return { groups, done, total: entries.length, totalText: `${done}/${entries.length} complete` };
}
