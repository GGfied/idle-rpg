import type { QuestJournalEntry, QuestReward } from '@features/story';
import { SKILLS } from '@core/progression';

export type JournalStatus = QuestJournalEntry['status'];

/** Section order in the journal: what to do next first, finished last. */
export const STATUS_ORDER: readonly JournalStatus[] = [
  'inProgress',
  'notStarted',
  'locked',
  'complete',
];

export const STATUS_LABEL: Record<JournalStatus, string> = {
  inProgress: 'In progress',
  notStarted: 'Not started',
  locked: 'Locked',
  complete: 'Completed',
};

/** OSRS convention: not started red, in progress yellow, complete green; locked grey. CSS var name. */
export const STATUS_COLOR_VAR: Record<JournalStatus, string> = {
  notStarted: 'var(--quest-todo)',
  inProgress: 'var(--quest-doing)',
  complete: 'var(--quest-done)',
  locked: 'var(--quest-locked)',
};

export interface JournalGroup {
  status: JournalStatus;
  label: string;
  entries: QuestJournalEntry[];
}

/** Group by status in STATUS_ORDER (empty groups dropped), each sorted by name. */
export function groupJournal(entries: readonly QuestJournalEntry[]): JournalGroup[] {
  return STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_LABEL[status],
    entries: entries
      .filter((e) => e.status === status)
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((g) => g.entries.length > 0);
}

export interface RewardLine {
  kind: 'xp' | 'coins' | 'questPoints' | 'item';
  text: string;
  itemId?: string;
  name?: string;
  count?: number;
}

const skillName = (id: string): string => SKILLS.find((s) => s.id === id)?.name ?? id;

/** Flatten a QuestReward into display lines (quest points passed separately from the def). */
export function rewardLines(
  reward: QuestReward,
  questPoints: number,
  itemName: (id: string) => string,
): RewardLine[] {
  const lines: RewardLine[] = [];
  if (questPoints > 0)
    lines.push({
      kind: 'questPoints',
      text: `${questPoints} quest point${questPoints === 1 ? '' : 's'}`,
    });
  for (const [skill, xp] of Object.entries(reward.xp ?? {}))
    lines.push({ kind: 'xp', text: `${xp.toLocaleString()} ${skillName(skill)} XP` });
  if (reward.coins) lines.push({ kind: 'coins', text: `${reward.coins.toLocaleString()} coins` });
  for (const it of reward.items ?? []) {
    const name = itemName(it.itemId);
    lines.push({
      kind: 'item',
      text: `${it.count > 1 ? `${it.count} x ` : ''}${name}`,
      itemId: it.itemId,
      name,
      count: it.count,
    });
  }
  return lines;
}

export interface QuestCompleteNotice {
  /** Unique, increasing: queue key. */
  id: number;
  questId: string;
  name: string;
  questPoints: number;
  reward: QuestReward;
}
