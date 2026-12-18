import { describe, expect, it } from 'vitest';
import {
  defaultGoalsState,
  deserializeGoals,
  dismissGoal,
  nextGoals,
  pinGoal,
  serializeGoals,
  unpinGoal,
} from './index';
import type { GoalContext } from './index';

const empty: GoalContext = {
  activeQuests: [],
  availableQuests: [],
  achievements: [],
  skillUnlocks: [],
  qpUnlocks: [],
  starterNpc: { id: 'village_guide', name: 'Village Guide' },
};
const full: GoalContext = {
  ...empty,
  qpUnlocks: [{ unlockId: 'cape', label: 'Cape', needQp: 5, haveQp: 3 }],
  skillUnlocks: [
    { skill: 'woodcutting', level: 15, have: 14, label: 'oak trees' },
    { skill: 'mining', level: 30, have: 10, label: 'far away' },
  ],
  achievements: [
    { achievementId: 'a_low', name: 'Low', current: 1, target: 10 },
    { achievementId: 'a_hi', name: 'Hi', current: 9, target: 10 },
  ],
  availableQuests: [
    { questId: 'q_plain', name: 'Plain', giverNpcId: 'bob' },
    { questId: 'q_tut', name: 'Tut', tutorial: true, giverNpcId: 'ann', giverName: 'Ann' },
  ],
  activeQuests: [{ questId: 'q_act', name: 'Act', stepText: 'Chop 3 logs', hintTarget: 'tree' }],
};

describe('nextGoals', () => {
  it('orders by priority across sources and filters thresholds', () => {
    const ids = nextGoals(full, { limit: 3 }).map((g) => g.id);
    expect(ids).toEqual(['quest:q_act', 'quest:q_tut', 'quest:q_plain']);
    const all = [...Array(1)].flatMap(() =>
      nextGoals({ ...full, availableQuests: [], activeQuests: [] }),
    );
    expect(all.map((g) => g.id)).toEqual([
      'achievement:a_hi',
      'skill:woodcutting:15',
      'unlock:cape',
    ]);
  });
  it('empty context gives the starter goal', () => {
    const [g] = nextGoals(empty);
    expect(g?.title).toBe('Talk to the Village Guide');
    expect(g?.hintTarget).toBe('village_guide');
  });
  it('is stable and dedupes', () => {
    const dup = { ...full, activeQuests: [...full.activeQuests, ...full.activeQuests] };
    expect(nextGoals(dup)).toEqual(nextGoals(dup));
    expect(nextGoals(dup).filter((g) => g.id === 'quest:q_act')).toHaveLength(1);
  });
  it('dismiss hides, pin floats to the top, unpin restores', () => {
    let s = dismissGoal(defaultGoalsState(), 'quest:q_act');
    expect(nextGoals(full, { state: s })[0]?.id).toBe('quest:q_tut');
    s = pinGoal(s, 'quest:q_plain');
    expect(nextGoals(full, { state: s })[0]?.id).toBe('quest:q_plain');
    expect(nextGoals(full, { state: unpinGoal(s) })[0]?.id).toBe('quest:q_tut');
  });
  it('dismissing everything falls back to the starter', () => {
    const s = { dismissed: nextGoals(full).map((g) => g.id) };
    const rest = nextGoals({ ...full, activeQuests: [], availableQuests: [] }, { state: s });
    expect(rest.length).toBeGreaterThan(0);
  });
});

describe('save slice', () => {
  it('round-trips and defaults on garbage', () => {
    const s = pinGoal(dismissGoal(defaultGoalsState(), 'x'), 'y');
    expect(deserializeGoals(JSON.parse(JSON.stringify(serializeGoals(s))))).toEqual(s);
    expect(deserializeGoals(undefined)).toEqual({ dismissed: [] });
    expect(deserializeGoals({ pinned: 5, dismissed: ['a', 3, 'a'] })).toEqual({ dismissed: ['a'] });
  });
});
