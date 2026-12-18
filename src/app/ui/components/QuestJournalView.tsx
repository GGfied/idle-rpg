import type { QuestJournalEntry } from '@features/story';
import { Panel } from '@app/ui/components/Panel';
import { STATUS_COLOR_VAR, STATUS_LABEL, groupJournal } from '@app/ui/questView';

export interface QuestJournalViewProps {
  entries: readonly QuestJournalEntry[];
  questPoints: number;
  selectedId: string | null;
  onSelect(id: string): void;
  onBack(): void;
}

function Detail({ entry, onBack }: { entry: QuestJournalEntry; onBack(): void }) {
  return (
    <div className="quest-detail" data-status={entry.status}>
      <button type="button" className="quest-back" aria-label="Back to quest list" onClick={onBack}>
        {'\u2190'} Quests
      </button>
      <h3 className="quest-name" style={{ color: STATUS_COLOR_VAR[entry.status] }}>
        {entry.name}
      </h3>
      <p className="quest-meta">
        {STATUS_LABEL[entry.status]} · {entry.difficulty} · {entry.questPoints} quest point
        {entry.questPoints === 1 ? '' : 's'}
      </p>
      <p>{entry.description}</p>
      {entry.status === 'inProgress' ? (
        <div className="quest-step">
          <strong>{entry.progressText}</strong>
          <p>{entry.stepText}</p>
        </div>
      ) : null}
      {entry.status === 'complete' ? (
        <p className="quest-step">Quest complete! You earned {entry.questPoints} quest points.</p>
      ) : null}
      {entry.status === 'locked'
        ? entry.requirementTexts.map((t) => (
            <p key={t} className="quest-req">
              {t}
            </p>
          ))
        : null}
    </div>
  );
}

/** Presentational journal: list grouped by status, or the detail of the selected quest. */
export function QuestJournalView({
  entries,
  questPoints,
  selectedId,
  onSelect,
  onBack,
}: QuestJournalViewProps) {
  const selected = selectedId ? entries.find((e) => e.id === selectedId) : undefined;
  return (
    <Panel title="Quest Journal">
      <p className="quest-points">Quest points: {questPoints}</p>
      {selected ? (
        <Detail entry={selected} onBack={onBack} />
      ) : (
        groupJournal(entries).map((g) => (
          <section key={g.status} className="quest-group">
            <h3 className="quest-group-title">{g.label}</h3>
            <ul className="quest-list">
              {g.entries.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    className="quest-entry"
                    data-status={e.status}
                    style={{ color: STATUS_COLOR_VAR[e.status] }}
                    onClick={() => onSelect(e.id)}
                  >
                    <span>{e.name}</span>
                    {e.status === 'locked' && e.requirementTexts[0] ? (
                      <small className="quest-req">{e.requirementTexts[0]}</small>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </Panel>
  );
}
