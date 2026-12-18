import { ItemSlot } from '@app/ui/components/ItemSlot';
import { rewardLines } from '@app/ui/questView';
import type { QuestCompleteNotice } from '@app/ui/questView';

export interface QuestCompleteViewProps {
  notice: QuestCompleteNotice;
  /** Further popups waiting behind this one. */
  waiting: number;
  itemName(id: string): string;
  onDismiss(): void;
}

/** "Quest complete!" popup body: name, quest points, rewards, dismiss button. */
export function QuestCompleteView({
  notice,
  waiting,
  itemName,
  onDismiss,
}: QuestCompleteViewProps) {
  const lines = rewardLines(notice.reward, notice.questPoints, itemName);
  return (
    <div className="quest-complete" role="dialog" aria-label="Quest complete">
      <strong className="quest-complete-title">Quest complete!</strong>
      <span className="quest-complete-name">{notice.name}</span>
      <ul className="quest-rewards">
        {lines.map((l) => (
          <li key={l.text}>
            {l.kind === 'item' ? (
              <ItemSlot itemId={l.itemId} name={l.name} quantity={l.count} />
            ) : null}
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="quest-dismiss" onClick={onDismiss}>
        {waiting > 0 ? `Continue (${waiting} more)` : 'Continue'}
      </button>
    </div>
  );
}
