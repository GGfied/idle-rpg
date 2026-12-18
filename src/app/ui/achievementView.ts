import type { AchievementList, AchievementReward } from '@features/achievements';
import { SKILLS } from '@core/progression';

export type AchievementFilter = 'all' | AchievementList['groups'][number]['category'];

/** Popup payload; `id` is unique + increasing (queue key). */
export interface AchievementNotice {
  id: number;
  achievementId: string;
  name: string;
  reward?: AchievementReward;
}

const skillName = (id: string): string => SKILLS.find((s) => s.id === id)?.name ?? id;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Category chips: "All" first, then each category that has entries. */
export function filterChips(list: AchievementList): { id: AchievementFilter; label: string }[] {
  return [
    { id: 'all', label: 'All' },
    ...list.groups.map((g) => ({
      id: g.category as AchievementFilter,
      label: `${cap(g.category)} ${g.done}/${g.total}`,
    })),
  ];
}

/** Groups to show for the active chip. */
export function visibleGroups(list: AchievementList, filter: AchievementFilter) {
  return filter === 'all' ? list.groups : list.groups.filter((g) => g.category === filter);
}

/** Reward text lines ("50 coins", "30 Mining XP", "2 x Bronze axe", "Title: Lumberjack"). */
export function achievementRewardLines(
  reward: AchievementReward | undefined,
  itemName: (id: string) => string,
): string[] {
  if (!reward) return [];
  const out: string[] = [];
  if (reward.coins) out.push(`${reward.coins.toLocaleString()} coins`);
  for (const x of reward.xp ?? [])
    out.push(`${x.amount.toLocaleString()} ${skillName(x.skill)} XP`);
  for (const i of reward.items ?? [])
    out.push(`${i.qty > 1 ? `${i.qty} x ` : ''}${itemName(i.id)}`);
  if (reward.title) out.push(`Title: ${reward.title}`);
  return out;
}
