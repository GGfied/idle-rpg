import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { QuestJournalEntry } from '@features/story';
import { QuestJournalView } from '@app/ui/components/QuestJournalView';
import { QuestCompleteView } from '@app/ui/components/QuestCompleteView';
import { groupJournal, type QuestCompleteNotice } from '@app/ui/questView';

const e = (id: string, status: QuestJournalEntry['status'], x = {}): QuestJournalEntry => ({
  id,
  name: id.toUpperCase(),
  description: `About ${id}`,
  difficulty: 'novice',
  questPoints: 2,
  status,
  stepText: '',
  progressText: '',
  requirementTexts: [],
  ...x,
});
const entries = [
  e('a', 'notStarted'),
  e('b', 'inProgress', { stepText: 'Kill 3 rats', progressText: 'Step 2 of 4 (1/3)' }),
  e('c', 'complete'),
  e('d', 'locked', { requirementTexts: ['Requires Cooking 5 (you: 2)'] }),
];
const txt = (n: React.ReactElement) => renderToStaticMarkup(n).replace(/<!-- -->/g, '');
const view = (selectedId: string | null) =>
  txt(
    <QuestJournalView
      entries={entries}
      questPoints={7}
      selectedId={selectedId}
      onSelect={() => {}}
      onBack={() => {}}
    />,
  );

describe('QuestJournalView', () => {
  it('shows points, status colours and locked requirement', () => {
    const html = view(null);
    expect(html).toContain('Quest points: 7');
    expect(html).toContain('color:var(--quest-todo)');
    expect(html).toContain('color:var(--quest-doing)');
    expect(html).toContain('color:var(--quest-done)');
    expect(html).toContain('color:var(--quest-locked)');
    expect(html).toContain('Requires Cooking 5 (you: 2)');
    expect(html.indexOf('B<')).toBeLessThan(html.indexOf('A<'));
    expect(html.indexOf('A<')).toBeLessThan(html.indexOf('D<'));
    expect(html.indexOf('D<')).toBeLessThan(html.indexOf('C<'));
  });
  it('detail shows step and progress, or completed summary', () => {
    const doing = view('b');
    expect(doing).toContain('Step 2 of 4 (1/3)');
    expect(doing).toContain('Kill 3 rats');
    expect(doing).toContain('About b');
    expect(view('c')).toContain('Quest complete!');
  });
  it('drops empty groups', () => {
    expect(groupJournal([e('a', 'complete')]).map((g) => g.status)).toEqual(['complete']);
  });
});

const notice = (id: number): QuestCompleteNotice => ({
  id,
  questId: 'q',
  name: 'Rat Catcher',
  questPoints: 1,
  reward: { xp: { cooking: 300 }, coins: 50, items: [{ itemId: 'bronze_axe', count: 1 }] },
});

describe('QuestCompleteView', () => {
  const render = (waiting: number, onDismiss = () => {}) =>
    QuestCompleteView({ notice: notice(1), waiting, itemName: (i) => `Item ${i}`, onDismiss });
  it('lists rewards and the item slot', () => {
    const html = txt(render(0));
    expect(html).toContain('Rat Catcher');
    expect(html).toContain('1 quest point');
    expect(html).toContain('300 Cooking XP');
    expect(html).toContain('50 coins');
    expect(html).toContain('Item bronze_axe');
    expect(html).toContain('class="slot slot-full"');
  });
  it('dismiss button calls onDismiss and shows queue count', () => {
    const fn = vi.fn();
    const root = render(2, fn);
    expect(txt(root)).toContain('Continue (2 more)');
    const kids = (root.props as { children: unknown[] }).children;
    const btn = kids.find(
      (k) => (k as { type?: string })?.type === 'button',
    ) as React.ReactElement<{ onClick(): void }>;
    btn.props.onClick();
    expect(fn).toHaveBeenCalledOnce();
  });
});
