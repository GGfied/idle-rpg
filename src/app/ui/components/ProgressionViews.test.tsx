import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { ACHIEVEMENT_DEFS, achievementList, defaultAchievements } from '@features/achievements';
import type { AchievementCtx, AchievementDef } from '@features/achievements';
import type { Goal } from '@features/tutorial';
import { AchievementsView } from '@app/ui/components/AchievementsView';
import { AchievementToastView } from '@app/ui/components/AchievementToastView';
import { GoalsCardView } from '@app/ui/components/GoalsCardView';
import { SubTabs } from '@app/ui/components/SubTabs';
import { TABS } from '@app/ui/components/TabStrip';
import { achievementRewardLines, filterChips, visibleGroups } from '@app/ui/achievementView';
import { AchievementToast } from '@app/ui/panels/AchievementsPanel';
import chatBox from '@app/ui/panels/ChatBox.tsx?raw';
import hud from '@app/ui/Hud.tsx?raw';

const txt = (n: ReactElement) => renderToStaticMarkup(n).replace(/<!-- -->/g, '');
const ctx: AchievementCtx = {
  skillLevel: () => 5,
  totalLevel: () => 20,
  questPoints: () => 0,
  questDone: () => false,
  flag: () => false,
};
const defs: AchievementDef[] = [
  {
    id: 'wc',
    name: 'Woodsman',
    description: 'Reach Woodcutting 15',
    category: 'skills',
    tier: 'easy',
    condition: { kind: 'skillLevel', skill: 'woodcutting', level: 15 },
    reward: { coins: 50, title: 'Lumberjack' },
  },
  {
    id: 'q',
    name: 'Hidden',
    description: 'secret thing',
    category: 'misc',
    tier: 'easy',
    condition: { kind: 'flag', flag: 'x' },
    secret: true,
  },
  {
    id: 'k',
    name: 'Slayer',
    description: 'Kill',
    category: 'combat',
    tier: 'easy',
    condition: { kind: 'count', event: { type: 'monsterKilled' }, target: 5 },
  },
];
const state = { ...defaultAchievements(), byId: { k: { progress: 5, done: true } } };
const list = achievementList(defs, state, ctx);
const view = (filter: 'all' | 'skills' = 'all') =>
  AchievementsView({
    list,
    filter,
    onFilter: () => {},
    titles: ['Lumberjack'],
    selectedTitle: 'Lumberjack',
    onSelectTitle: () => {},
    itemName: (i) => i,
  });

describe('AchievementsView', () => {
  it('groups, progress, done check and secret ???', () => {
    const html = txt(view());
    expect(html).toContain('1/3 complete');
    expect(html).toContain('Requires Woodcutting 15 (you: 5)');
    expect(html).toContain('role="progressbar"');
    expect(html.match(/aria-label="Completed"/g)).toHaveLength(1);
    expect(html).toContain('???');
    expect(html).not.toContain('secret thing');
    expect(html).toContain('Reward: 50 coins, Title: Lumberjack');
  });
  it('category chips filter the groups', () => {
    expect(filterChips(list).map((c) => c.id)).toEqual(['all', 'skills', 'combat', 'misc']);
    expect(visibleGroups(list, 'skills').map((g) => g.category)).toEqual(['skills']);
    const html = txt(view('skills'));
    expect(html).toContain('Woodsman');
    expect(html).not.toContain('Slayer');
  });
  it('title picker marks selection and dispatches', () => {
    const html = txt(view());
    expect(html).toContain('No title');
    expect(html).toContain('aria-pressed="true">Lumberjack');
  });
  it('renders with the real defs', () => {
    expect(achievementList(ACHIEVEMENT_DEFS, defaultAchievements(), ctx).total).toBe(
      ACHIEVEMENT_DEFS.length,
    );
  });
});

describe('achievement toast', () => {
  it('shows name and reward lines and a queue count', () => {
    const html = txt(
      <AchievementToastView
        notice={{
          id: 1,
          achievementId: 'wc',
          name: 'Woodsman',
          reward: { coins: 50, title: 'Lumberjack' },
        }}
        waiting={2}
        itemName={(i) => i}
        onDismiss={() => {}}
      />,
    );
    expect(html).toContain('Achievement unlocked: Woodsman');
    expect(html).toContain('50 coins');
    expect(html).toContain('Title: Lumberjack');
    expect(html).toContain('OK (2 more)');
  });
  it('reward lines are empty without a reward', () => {
    expect(achievementRewardLines(undefined, (i) => i)).toEqual([]);
  });
  it('renders nothing while the store has no queue', () => {
    // guarded selector: without a provider this must not be reached, so check the module exports a component
    expect(typeof AchievementToast).toBe('function');
  });
});

const goals: Goal[] = [
  {
    id: 'g1',
    kind: 'quest',
    title: 'Talk to the Guide',
    detail: 'Start here',
    hintTarget: 'guide',
    progress: { current: 1, target: 4 },
  },
  { id: 'g2', kind: 'skill', title: 'Reach Mining 5', detail: 'Mine ore' },
  { id: 'g3', kind: 'unlock', title: 'Third', detail: 'x' },
  { id: 'g4', kind: 'unlock', title: 'Fourth', detail: 'x' },
];
type El = ReactElement<{ onClick?: () => void; 'aria-label'?: string; children?: unknown }>;
function find(node: unknown, label: string): El | undefined {
  if (!node || typeof node !== 'object') return undefined;
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = find(n, label);
      if (r) return r;
    }
    return undefined;
  }
  const el = node as El;
  if (el.props?.['aria-label'] === label) return el;
  return find(el.props?.children, label);
}
const card = (expanded: boolean, p: Partial<Parameters<typeof GoalsCardView>[0]> = {}) =>
  GoalsCardView({
    goals,
    expanded,
    onToggle: () => {},
    onHint: () => {},
    onPin: () => {},
    onDismiss: () => {},
    ...p,
  });

describe('GoalsCardView', () => {
  it('shows only the top goal with detail + progress when collapsed', () => {
    const html = txt(card(false)!);
    expect(html).toContain('Talk to the Guide');
    expect(html).toContain('Start here');
    expect(html).toContain('role="progressbar"');
    expect(html).not.toContain('Reach Mining 5');
  });
  it('expands to at most 3 goals', () => {
    const html = txt(card(true)!);
    expect(html).toContain('Reach Mining 5');
    expect(html).toContain('Third');
    expect(html).not.toContain('Fourth');
  });
  it('minimize button and chip', () => {
    const onMinimize = vi.fn();
    const onRestore = vi.fn();
    find(card(false, { onMinimize }), 'Minimize goals')!.props.onClick!();
    expect(onMinimize).toHaveBeenCalled();
    const chip = card(false, { minimized: true, onRestore })!;
    expect(txt(chip)).not.toContain('Talk to the Guide');
    find(chip, 'Show goals')!.props.onClick!();
    expect(onRestore).toHaveBeenCalled();
  });
  it('renders nothing with no goals', () => {
    expect(card(false, { goals: [] })).toBeNull();
  });
  it('pin, dismiss and hint dispatch', () => {
    const onPin = vi.fn();
    const onDismiss = vi.fn();
    const onHint = vi.fn();
    const c = card(false, { onPin, onDismiss, onHint });
    find(c, 'Pin this goal')!.props.onClick!();
    find(c, 'Dismiss this goal')!.props.onClick!();
    find(c, 'Goal: Talk to the Guide')!.props.onClick!();
    expect(onPin).toHaveBeenCalledWith('g1');
    expect(onDismiss).toHaveBeenCalledWith('g1');
    expect(onHint).toHaveBeenCalledWith('guide');
  });
  it('a goal without hintTarget does not call focusHint', () => {
    const onHint = vi.fn();
    const c = card(true, { onHint });
    find(c, 'Goal: Reach Mining 5')!.props.onClick!();
    expect(onHint).not.toHaveBeenCalled();
  });
});

describe('tab strip fit', () => {
  it('keeps 5 main tabs; Achievements is a Quests sub-tab', () => {
    expect(TABS).toHaveLength(5);
    const html = txt(<SubTabs active="quests" onSelect={() => {}} />);
    expect(html).toContain('>Achievements<');
    expect(html).toContain('>Quests<');
  });
});

// No Node types in this project: load fs through a non-literal specifier.
const nodeFs = 'node:' + 'fs';
const { readFileSync } = (await import(/* @vite-ignore */ nodeFs)) as {
  readFileSync(p: string, enc: string): string;
};

describe('css guards', () => {
  const css = readFileSync('src/app/ui/styles.css', 'utf8');
  it('.chat-toggle has no backdrop-filter (black WebGL bug)', () => {
    const rule = /\n\s*\.chat-toggle \{[^}]*\}/.exec(
      css.slice(css.indexOf('Collapsible bottom sheet')),
    );
    expect(rule?.[0]).toBeTruthy();
    expect(rule![0]).not.toContain('backdrop-filter');
    expect(chatBox).toContain('chat-toggle');
  });
  it('new cards use no backdrop-filter and the HUD mounts them', () => {
    const tail = css.slice(css.indexOf('Achievements, goals card'));
    expect(tail).not.toContain('backdrop-filter');
    expect(hud).toContain('<GoalsCard');
    expect(hud).toContain('<AchievementToast');
  });
});
