import { useState } from 'react';
import type { QuestJournalEntry } from '@features/story';
import { CONTENT } from '@app/registry';
import { useApp } from '@app/ui/context';
import { QuestJournalView } from '@app/ui/components/QuestJournalView';
import { QuestCompleteView } from '@app/ui/components/QuestCompleteView';
import type { QuestCompleteNotice } from '@app/ui/questView';

/**
 * TODO(integrator): the store must expose these. Until then the guarded selectors return
 * empty values and the panels render nothing useful but never crash.
 *   s.questJournal: { entries: QuestJournalEntry[]; questPoints: number }
 *       (memoised: recompute only on quest events, so ticks do not re-render)
 *   s.questCompleteQueue: QuestCompleteNotice[]   (FIFO; head is shown)
 *   s.dismissQuestComplete(): void                (shift the head)
 */
interface QuestSlice {
  questJournal?: { entries: QuestJournalEntry[]; questPoints: number };
  questCompleteQueue?: QuestCompleteNotice[];
  dismissQuestComplete?: () => void;
}
const EMPTY: QuestJournalEntry[] = [];
const NONE: QuestCompleteNotice[] = [];
const slice = (s: unknown): QuestSlice => s as QuestSlice;
const itemName = (id: string): string => CONTENT.items.get(id)?.name ?? id;

export function QuestPanel() {
  const entries = useApp((s) => slice(s).questJournal?.entries ?? EMPTY);
  const points = useApp((s) => slice(s).questJournal?.questPoints ?? 0);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <QuestJournalView
      entries={entries}
      questPoints={points}
      selectedId={selected}
      onSelect={setSelected}
      onBack={() => setSelected(null)}
    />
  );
}

export function QuestCompletePopup() {
  const queue = useApp((s) => slice(s).questCompleteQueue ?? NONE);
  const dismiss = useApp((s) => slice(s).dismissQuestComplete);
  const head = queue[0];
  if (!head) return null;
  return (
    <QuestCompleteView
      key={head.id}
      notice={head}
      waiting={queue.length - 1}
      itemName={itemName}
      onDismiss={() => dismiss?.()}
    />
  );
}
