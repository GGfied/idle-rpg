import type { Goal } from '@features/tutorial';
import { ProgressBar } from '@app/ui/components/ProgressBar';

export interface GoalsCardViewProps {
  goals: readonly Goal[];
  expanded: boolean;
  onToggle(): void;
  onHint(target: string): void;
  onPin(id: string): void;
  onDismiss(id: string): void;
}

/** Goals card: top goal always; expanded shows up to 3. Tap a goal with a hintTarget to be pointed at it. */
export function GoalsCardView({
  goals,
  expanded,
  onToggle,
  onHint,
  onPin,
  onDismiss,
}: GoalsCardViewProps) {
  if (goals.length === 0) return null;
  const shown = expanded ? goals.slice(0, 3) : goals.slice(0, 1);
  return (
    <div className="goals-card" data-expanded={expanded} role="region" aria-label="Goals">
      {shown.map((g, i) => (
        <div key={g.id} className="goal-row" data-kind={g.kind}>
          <button
            type="button"
            className="goal-main"
            aria-label={`Goal: ${g.title}`}
            onClick={() => {
              if (g.hintTarget) onHint(g.hintTarget);
            }}
          >
            <span className="goal-title">{g.title}</span>
            <span className="goal-detail">{g.detail}</span>
            {g.progress ? (
              <ProgressBar
                value={g.progress.current}
                max={g.progress.target}
                label={`${g.title} progress`}
              />
            ) : null}
          </button>
          <button
            type="button"
            className="goal-btn"
            aria-label={`Pin ${g.title}`}
            onClick={() => onPin(g.id)}
          >
            Pin
          </button>
          <button
            type="button"
            className="goal-btn"
            aria-label={`Dismiss ${g.title}`}
            onClick={() => onDismiss(g.id)}
          >
            {'\u2715'}
          </button>
          {i === 0 && goals.length > 1 ? (
            <button
              type="button"
              className="goal-more"
              aria-expanded={expanded}
              aria-label={expanded ? 'Show fewer goals' : `Show ${Math.min(goals.length, 3)} goals`}
              onClick={onToggle}
            >
              {expanded ? '\u25BE' : `\u25B4 ${Math.min(goals.length, 3)}`}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
