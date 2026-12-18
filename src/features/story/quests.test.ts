import { describe, expect, it } from 'vitest';
import type { QuestContext, QuestDef } from './questTypes';
import {
  applyEvents,
  createQuests,
  deserializeQuests,
  questDone,
  questJournal,
  serializeQuests,
  startQuest,
} from './quests';

const def: QuestDef = {
  id: 'test_quest',
  name: 'Test Quest',
  description: 'A test.',
  difficulty: 'novice',
  questPoints: 2,
  requirements: [{ type: 'skillLevel', skill: 'cooking', level: 5 }],
  startNpc: 'npc_a',
  startDialogue: 'dlg_a',
  reward: {
    xp: { cooking: 100 },
    coins: 50,
    items: [{ itemId: 'bread', count: 1 }],
    flags: ['done'],
  },
  steps: [
    {
      id: 'rats',
      journal: 'Slay 3 rats.',
      condition: { kind: 'event', type: 'targetDied', where: { target: 'giant_rat' }, count: 3 },
    },
    { id: 'talk', journal: 'Talk to Bob.', condition: { kind: 'talkedTo', npc: 'bob' } },
    { id: 'bring', journal: 'Bring 2 logs.', condition: { kind: 'hasItem', item: 'logs', qty: 2 } },
    { id: 'flag', journal: 'Wait.', condition: { kind: 'flag', flag: 'ready' } },
    {
      id: 'lvl',
      journal: 'Reach 10.',
      condition: { kind: 'skillLevel', skill: 'cooking', level: 10 },
    },
  ],
};
const defs = [def];

function ctx(o: { cook?: number; logs?: number; flags?: string[] } = {}): QuestContext {
  const c: QuestContext = {
    itemCount: () => o.logs ?? 0,
    skillLevel: () => o.cook ?? 1,
    flag: (f) => o.flags?.includes(f) ?? false,
    evaluate: (r) => {
      if (r.type !== 'skillLevel') return { met: true, text: '' };
      const cur = o.cook ?? 1;
      return {
        met: cur >= r.level,
        text: `Requires Cooking ${r.level} (you: ${cur})`,
        current: cur,
      };
    },
  };
  return c;
}
const died = { type: 'targetDied', target: 'giant_rat' };

describe('quests', () => {
  it('start checks requirements', () => {
    const r = startQuest(defs, createQuests(), 'test_quest', ctx());
    expect(r.ok).toBe(false);
    const r2 = startQuest(defs, createQuests(), 'test_quest', ctx({ cook: 5 }));
    expect(r2.ok && r2.value.events).toEqual([{ type: 'questStarted', questId: 'test_quest' }]);
  });

  it('runs every condition kind to completion, reward once', () => {
    const c0 = ctx({ cook: 5 });
    const started = startQuest(defs, createQuests(), 'test_quest', c0);
    if (!started.ok) throw new Error('start');
    let s = started.value.state;
    let r = applyEvents(defs, s, [died, { type: 'targetDied', target: 'cow' }, died], c0);
    expect(r.events).toEqual([]);
    expect(s.quests['test_quest']?.step).toBe(0);
    s = r.state;
    expect(s.quests['test_quest']?.counters['rats']).toBe(2);
    r = applyEvents(defs, s, [died], c0);
    s = r.state;
    expect(r.events.map((e) => e.type)).toEqual(['questStepCompleted']);
    expect(s.quests['test_quest']?.step).toBe(1);
    // talk
    s = applyEvents(defs, s, [{ type: 'npcTalkedTo', npc: 'bob' }], c0).state;
    expect(s.quests['test_quest']?.step).toBe(2);
    // items + flag already true: chains through two steps
    const c1 = ctx({ cook: 5, logs: 2, flags: ['ready'] });
    r = applyEvents(defs, s, [], c1);
    s = r.state;
    expect(s.quests['test_quest']?.step).toBe(4);
    expect(applyEvents(defs, s, [], c1).events).toEqual([]);
    r = applyEvents(defs, s, [], ctx({ cook: 10 }));
    expect(r.events.map((e) => e.type)).toEqual(['questStepCompleted', 'questCompleted']);
    expect(r.state.questPoints).toBe(2);
    expect(questDone(r.state, 'test_quest')).toBe(true);
    const again = applyEvents(defs, r.state, [died], ctx({ cook: 10 }));
    expect(again.events).toEqual([]);
    expect(again.state).toBe(r.state);
  });

  it('journal shows locked requirement, step text and progress', () => {
    let j = questJournal(defs, createQuests(), ctx({ cook: 2 }))[0];
    expect(j?.status).toBe('locked');
    expect(j?.requirementTexts).toEqual(['Requires Cooking 5 (you: 2)']);
    const c = ctx({ cook: 5 });
    const st = startQuest(defs, createQuests(), 'test_quest', c);
    if (!st.ok) throw new Error('start');
    j = questJournal(defs, st.value.state, c)[0];
    expect(j?.status).toBe('inProgress');
    expect(j?.stepText).toBe('Slay 3 rats.');
    expect(j?.progressText).toBe('Step 1 of 5 (0/3)');
  });

  it('save round-trips and untrusted saves are sanitized', () => {
    const c = ctx({ cook: 5 });
    const st = startQuest(defs, createQuests(), 'test_quest', c);
    if (!st.ok) throw new Error('start');
    const s = applyEvents(defs, st.value.state, [died], c).state;
    expect(deserializeQuests(serializeQuests(s), defs)).toEqual(s);
    expect(deserializeQuests(null, defs)).toEqual(createQuests());
    expect(deserializeQuests('x', defs)).toEqual(createQuests());
    const bad = deserializeQuests(
      {
        questPoints: 999,
        quests: {
          test_quest: { status: 'complete', step: -4, counters: { rats: -1, evil: 5, talk: 1.5 } },
          ghost: { status: 'inProgress', step: 0, counters: {} },
          __proto__: { status: 'complete' },
        },
      },
      defs,
    );
    expect(Object.keys(bad.quests)).toEqual(['test_quest']);
    expect(bad.quests['test_quest']).toEqual({ status: 'complete', step: 0, counters: {} });
    expect(bad.questPoints).toBe(2);
    expect(deserializeQuests({ quests: { test_quest: { status: 'bogus' } } }, defs).quests).toEqual(
      {},
    );
  });
});
