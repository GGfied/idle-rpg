import { afterEach, describe, expect, it } from 'vitest';
import { evaluateRequirement, type Requirement } from '@core/contracts';
import { DIALOGUES, advance, currentView, startDialogue } from './index';
import type { DialogueContext, DialogueDef } from './index';

const verdict = (met: boolean): DialogueContext => ({
  evaluate: (req) => ({
    ...evaluateRequirement(req, {
      skillLevel: () => 0,
      itemCount: () => 0,
      questDone: () => false,
      flag: () => false,
    }),
    met,
  }),
});
const allow = verdict(true);
const deny = verdict(false);

const gated: DialogueDef = {
  id: 'test_gated',
  npcId: 'banker',
  npcName: 'Banker',
  start: 'menu',
  nodes: {
    menu: {
      type: 'choice',
      options: [
        {
          text: 'Open',
          next: 'act',
          requirement: { type: 'skillLevel', skill: 'mining', level: 5 },
        },
        { text: 'Leave', next: 'bye' },
      ],
    },
    act: { type: 'action', intent: { type: 'giveItem', itemId: 'x' }, next: 'bye' },
    bye: { type: 'end' },
  },
};

let tmp: DialogueDef | undefined;
afterEach(() => {
  if (tmp) DIALOGUES.splice(DIALOGUES.indexOf(tmp), 1);
  tmp = undefined;
  const i = DIALOGUES.indexOf(gated);
  if (i >= 0) DIALOGUES.splice(i, 1);
});

function successors(def: DialogueDef, id: string): string[] {
  const n = def.nodes[id];
  if (!n) return [];
  if (n.type === 'say') return [n.next];
  if (n.type === 'choice') return n.options.map((o) => o.next);
  if (n.type === 'action') return n.next ? [n.next] : [];
  return [];
}

function reach(def: DialogueDef, from: string): Set<string> {
  const seen = new Set<string>();
  const todo = [from];
  while (todo.length) {
    const id = todo.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    expect(def.nodes[id], `${def.id}: missing node ${id}`).toBeDefined();
    todo.push(...successors(def, id));
  }
  return seen;
}

describe('every dialogue tree', () => {
  for (const def of DIALOGUES) {
    it(`${def.id}: all nodes reachable, every node can reach an end`, () => {
      expect([...reach(def, def.start)].sort()).toEqual(Object.keys(def.nodes).sort());
      for (const id of Object.keys(def.nodes)) {
        const ends = [...reach(def, id)].filter((n) => def.nodes[n]?.type === 'end');
        expect(ends.length, `${def.id}: ${id} cannot end`).toBeGreaterThan(0);
      }
      expect(['say', 'choice']).toContain(def.nodes[def.start]?.type);
    });

    it(`${def.id}: terminates when the player always picks the last option`, () => {
      let s = startDialogue(def.id, allow);
      for (let i = 0; i < 50 && !s.done; i++) {
        const v = currentView(s);
        s = advance(s, v && v.choices.length ? v.choices.length - 1 : undefined).state;
      }
      expect(s.done).toBe(true);
    });
  }

  it('has unique ids', () => {
    const ids = DIALOGUES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('banker_greeting bank name', () => {
  it.each([
    ['no vars (default)', undefined, 'Willowbrook Bank'],
    ['Willowbrook', { place: 'Willowbrook' }, 'Willowbrook Bank'],
    ['Fernhaven', { place: 'Fernhaven' }, 'Fernhaven Bank'],
  ])('%s', (_n, vars, expected) => {
    const v = currentView(startDialogue('banker_greeting', allow, vars));
    expect(v?.text).toContain(expected);
    expect(v?.text).not.toContain('{');
  });
});

describe('banker_greeting', () => {
  it('greets, then offers four choices', () => {
    let s = startDialogue('banker_greeting', allow);
    const hello = currentView(s);
    expect(hello?.speaker).toBe('banker');
    expect(hello?.text).toContain('Willowbrook Bank');
    s = advance(s).state;
    expect(currentView(s)?.choices.map((c) => c.text)).toEqual([
      "I'd like to access my bank.",
      'What is this place?',
      'Any odd jobs going?',
      'Nothing, thanks.',
    ]);
  });

  it('opening the bank emits openPanel bankPanel and ends', () => {
    const s = advance(startDialogue('banker_greeting', allow)).state;
    const r = advance(s, 0);
    expect(r.intents).toEqual([{ type: 'openPanel', panel: 'bankPanel' }]);
    expect(r.done).toBe(true);
    expect(currentView(r.state)).toBeNull();
  });

  it('"What is this place?" explains then returns to the choice', () => {
    let s = advance(startDialogue('banker_greeting', allow)).state;
    s = advance(s, 1).state;
    expect(currentView(s)?.choices).toEqual([]);
    s = advance(s).state;
    expect(currentView(s)?.choices).toHaveLength(4);
  });

  it('"Nothing, thanks." ends with no intents', () => {
    const s = advance(startDialogue('banker_greeting', allow)).state;
    const r = advance(s, 3);
    expect(r.done).toBe(true);
    expect(r.intents).toEqual([]);
  });

  it('ignores a missing or out-of-range choice', () => {
    const s = advance(startDialogue('banker_greeting', allow)).state;
    expect(advance(s).state).toBe(s);
    expect(advance(s, 9).state).toBe(s);
  });
});

describe('choice requirements', () => {
  it('lists locked choices with requirement text and blocks them', () => {
    DIALOGUES.push(gated);
    const s = startDialogue('test_gated', deny);
    expect(currentView(s)?.choices).toEqual([
      {
        index: 0,
        text: 'Open',
        locked: true,
        hidden: false,
        requirementText: 'Requires Mining 5 (you: 0)',
      },
      { index: 1, text: 'Leave', locked: false, hidden: false },
    ]);
    const r = advance(s, 0);
    expect(r.state).toBe(s);
    expect(r.intents).toEqual([]);
    expect(r.done).toBe(false);
  });

  it('unlocks when the context meets the requirement', () => {
    DIALOGUES.push(gated);
    const seen: Requirement[] = [];
    const ctx: DialogueContext = {
      evaluate: (r) => (seen.push(r), { met: true, text: '' }),
    };
    const s = startDialogue('test_gated', ctx);
    expect(currentView(s)?.choices[0]).toEqual({
      index: 0,
      text: 'Open',
      locked: false,
      hidden: false,
    });
    expect(advance(s, 0).intents).toEqual([{ type: 'giveItem', itemId: 'x' }]);
    expect(seen[0]).toEqual({ type: 'skillLevel', skill: 'mining', level: 5 });
  });
});

describe('choice requirements via evaluate()', () => {
  const evalCtx = (level: number, hidden = false): DialogueContext => ({
    evaluate: (req) =>
      evaluateRequirement({ ...req, hidden } as Requirement, {
        skillLevel: () => level,
        itemCount: () => 0,
        questDone: () => false,
        flag: () => false,
      }),
  });
  const woodGate = (extra: object = {}): DialogueDef => ({
    ...gated,
    nodes: {
      ...gated.nodes,
      menu: {
        type: 'choice',
        options: [
          {
            text: 'Chop',
            next: 'bye',
            requirement: { type: 'skillLevel', skill: 'woodcutting', level: 15, ...extra },
          },
          { text: 'Leave', next: 'bye' },
        ],
      },
    },
  });

  it('locked text comes from the evaluator', () => {
    DIALOGUES.push(woodGate());
    tmp = DIALOGUES[DIALOGUES.length - 1];
    const s = startDialogue('test_gated', evalCtx(5));
    expect(currentView(s)?.choices[0]).toEqual({
      index: 0,
      hidden: false,
      text: 'Chop',
      locked: true,
      requirementText: 'Requires Woodcutting 15 (you: 5)',
    });
    expect(advance(s, 0).state).toBe(s);
  });

  it('unlocks when the evaluator says met', () => {
    DIALOGUES.push(woodGate());
    tmp = DIALOGUES[DIALOGUES.length - 1];
    const s = startDialogue('test_gated', evalCtx(15));
    expect(currentView(s)?.choices[0]).toEqual({
      index: 0,
      text: 'Chop',
      locked: false,
      hidden: false,
    });
  });

  it('hidden unmet shows ???', () => {
    DIALOGUES.push(woodGate());
    tmp = DIALOGUES[DIALOGUES.length - 1];
    const s = startDialogue('test_gated', evalCtx(5, true));
    expect(currentView(s)?.choices[0]?.requirementText).toBe('???');
  });
});

describe('errors', () => {
  it('unknown dialogue id throws', () => {
    expect(() => startDialogue('nope', allow)).toThrow('Unknown dialogue "nope"');
  });
});

describe('arms_trader_greeting', () => {
  const def = DIALOGUES.find((d) => d.id === 'arms_trader_greeting');
  it('exists with npc id and non-empty lines', () => {
    expect(def?.npcId).toBe('arms_trader');
    for (const n of Object.values(def?.nodes ?? {})) {
      if (n.type === 'say') expect(n.text.trim().length).toBeGreaterThan(0);
    }
  });
  it('trade opens the village_arms shop and ends', () => {
    let s = startDialogue('arms_trader_greeting', allow);
    s = advance(s).state;
    s = advance(s).state;
    const r = advance(s, 0);
    expect(r.intents).toEqual([{ type: 'openPanel', panel: 'shop:village_arms' }]);
    expect(r.done).toBe(true);
  });
});
