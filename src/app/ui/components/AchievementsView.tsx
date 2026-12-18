import type { AchievementList } from '@features/achievements';
import { ProgressBar } from '@app/ui/components/ProgressBar';
import {
  achievementRewardLines,
  filterChips,
  visibleGroups,
  type AchievementFilter,
} from '@app/ui/achievementView';

export interface AchievementsViewProps {
  list: AchievementList;
  filter: AchievementFilter;
  onFilter(f: AchievementFilter): void;
  titles: readonly string[];
  selectedTitle: string | null;
  onSelectTitle(title: string | null): void;
  itemName(id: string): string;
}

/** Achievement list: total, category chips, title picker, entries with progress bars. */
export function AchievementsView({
  list,
  filter,
  onFilter,
  titles,
  selectedTitle,
  onSelectTitle,
  itemName,
}: AchievementsViewProps) {
  return (
    <div className="ach-panel">
      <p className="quest-points">{list.totalText}</p>
      <div className="ach-chips" role="group" aria-label="Category">
        {filterChips(list).map((c) => (
          <button
            key={c.id}
            type="button"
            className="ach-chip"
            aria-pressed={filter === c.id}
            onClick={() => onFilter(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      {titles.length > 0 ? (
        <div className="ach-titles" role="group" aria-label="Title">
          <button
            type="button"
            className="ach-chip"
            aria-pressed={selectedTitle === null}
            onClick={() => onSelectTitle(null)}
          >
            No title
          </button>
          {titles.map((t) => (
            <button
              key={t}
              type="button"
              className="ach-chip"
              aria-pressed={selectedTitle === t}
              onClick={() => onSelectTitle(t)}
            >
              {t}
            </button>
          ))}
        </div>
      ) : null}
      {visibleGroups(list, filter).map((g) => (
        <section key={g.category}>
          <h3 className="quest-group-title">
            {g.category} ({g.done}/{g.total})
          </h3>
          <ul className="quest-list">
            {g.entries.map((e) => {
              const rewards = achievementRewardLines(e.reward, itemName);
              return (
                <li key={e.id} className="ach-entry" data-done={e.done} data-secret={e.secret}>
                  <span className="ach-name">
                    {e.done ? (
                      <span className="ach-check" role="img" aria-label="Completed">
                        {'\u2713'}
                      </span>
                    ) : null}
                    {e.name}
                  </span>
                  <span className="quest-meta">{e.description}</span>
                  {e.secret ? null : (
                    <>
                      <ProgressBar
                        value={e.percent}
                        max={100}
                        label={`${e.name} progress`}
                        color={e.done ? 'var(--quest-done)' : undefined}
                      />
                      <span className="quest-req">{e.progressText}</span>
                      {rewards.length > 0 ? (
                        <span className="ach-reward">Reward: {rewards.join(', ')}</span>
                      ) : null}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
