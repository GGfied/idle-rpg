import { useState } from 'react';
import type { AchievementList } from '@features/achievements';
import { CONTENT } from '@app/registry';
import { useApp } from '@app/ui/context';
import { AchievementsView } from '@app/ui/components/AchievementsView';
import { AchievementToastView } from '@app/ui/components/AchievementToastView';
import type { AchievementFilter, AchievementNotice } from '@app/ui/achievementView';

/**
 * TODO(integrator): the store must expose these (selectors are guarded, nothing crashes before then).
 *   s.achievementsView: AchievementList & { titles: string[]; selectedTitle: string | null }
 *       = achievementList(defs, state, ctx) plus state.titles / state.selectedTitle
 *       (memoised: recompute on achievement/quest/level events only, not every tick)
 *   s.achievementQueue: AchievementNotice[]   (FIFO; head is shown; see ui/achievementView.ts)
 *   s.dismissAchievement(): void              (shift the head)
 *   s.selectTitle(title: string | null): void (selectTitle from @features/achievements, then persist)
 */
type AchievementsData = AchievementList & { titles?: string[]; selectedTitle?: string | null };
interface AchievementSlice {
  achievementsView?: AchievementsData;
  achievementQueue?: AchievementNotice[];
  dismissAchievement?: () => void;
  selectTitle?: (title: string | null) => void;
}
const EMPTY: AchievementsData = { groups: [], done: 0, total: 0, totalText: '0/0 complete' };
const NO_TITLES: string[] = [];
const NONE: AchievementNotice[] = [];
const slice = (s: unknown): AchievementSlice => s as AchievementSlice;
const itemName = (id: string): string => CONTENT.items.get(id)?.name ?? id;

export function AchievementsPanel() {
  const list = useApp((s) => slice(s).achievementsView ?? EMPTY);
  const select = useApp((s) => slice(s).selectTitle);
  const [filter, setFilter] = useState<AchievementFilter>('all');
  return (
    <AchievementsView
      list={list}
      filter={filter}
      onFilter={setFilter}
      titles={list.titles ?? NO_TITLES}
      selectedTitle={list.selectedTitle ?? null}
      onSelectTitle={(t) => select?.(t)}
      itemName={itemName}
    />
  );
}

export function AchievementToast() {
  const queue = useApp((s) => slice(s).achievementQueue ?? NONE);
  const dismiss = useApp((s) => slice(s).dismissAchievement);
  const head = queue[0];
  if (!head) return null;
  return (
    <AchievementToastView
      key={head.id}
      notice={head}
      waiting={queue.length - 1}
      itemName={itemName}
      onDismiss={() => dismiss?.()}
    />
  );
}
