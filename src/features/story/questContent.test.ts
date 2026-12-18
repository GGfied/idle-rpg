import { describe, expect, it } from 'vitest';
import { evaluateRequirement } from '@core/contracts';
import { SKILL_IDS } from '@core/progression';
import { DIALOGUES } from './data';
import { advance, currentView, startDialogue } from './logic';
import { QUESTS } from './questData';
import { applyEvents, createQuests, startQuest } from './quests';
import type { InputEvent, QuestContext, QuestDef, StepCondition } from './questTypes';
import type { DialogueContext, DialogueIntent } from './types';

/** Ids owned by other modules that quests and dialogues may mention (checked app-side against real data). */
const KNOWN_ITEMS = [
  'feather',
  'wayfarers_cape',
  'bronze_sword',
  'cooked_chicken',
  'bronze_dagger',
  'iron_bar',
  'iron_axe',
  'iron_pickaxe',
  'small_fishing_net',
  'raw_shrimp',
  'bronze_bar',
  'bones',
  'steel_bar',
  'steel_kiteshield',
  'wolf_pelt',
  'goblin_charm',
];

const openCtx: DialogueContext = { evaluate: () => ({ met: true, text: '' }) };

/** Walk every reachable node of a dialogue (all choices open); collect intents and visited ids. */
function walk(id: string): { intents: DialogueIntent[]; visited: Set<string> } {
  const def = DIALOGUES.find((d) => d.id === id);
  if (!def) throw new Error(`no dialogue ${id}`);
  const intents: DialogueIntent[] = [];
  const visited = new Set<string>();
  const seen = new Set<string>();
  const dfs = (state: ReturnType<typeof startDialogue>, pre: DialogueIntent[]): void => {
    intents.push(...pre);
    if (state.done) return;
    const key = state.nodeId;
    visited.add(key);
    if (seen.has(key)) return;
    seen.add(key);
    const n = def.nodes[key];
    if (n?.type === 'choice') {
      n.options.forEach((_, i) => {
        const r = advance(state, i);
        dfs(r.state, r.intents);
      });
    } else {
      const r = advance(state);
      dfs(r.state, r.intents);
    }
  };
  dfs(startDialogue(id, openCtx), []);
  return { intents, visited };
}

const allIntents = DIALOGUES.flatMap((d) => walk(d.id).intents);

function fakeCtx(o: { items?: Record<string, number>; flags?: string[] }): QuestContext {
  return {
    itemCount: (i) => o.items?.[i] ?? 0,
    skillLevel: () => 99,
    flag: (f) => o.flags?.includes(f) ?? false,
    evaluate: () => ({ met: true, text: '' }),
  };
}

function satisfy(c: StepCondition): {
  events: InputEvent[];
  items: Record<string, number>;
  flags: string[];
} {
  const none = { events: [] as InputEvent[], items: {}, flags: [] as string[] };
  switch (c.kind) {
    case 'event':
      return {
        ...none,
        events: Array.from({ length: c.count }, () => ({ type: c.type, ...c.where }) as InputEvent),
      };
    case 'talkedTo':
      return { ...none, events: [{ type: 'npcTalkedTo', npc: c.npc } as InputEvent] };
    case 'hasItem':
      return { ...none, items: { [c.item]: c.qty } };
    case 'flag':
      return { ...none, flags: [c.flag] };
    default:
      return none;
  }
}

describe('quest content', () => {
  it('has unique quests with sane shape', () => {
    expect(QUESTS).toHaveLength(13);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(13);
    for (const q of QUESTS) {
      expect(q.steps.length).toBeGreaterThanOrEqual(2);
      expect(q.steps.length).toBeLessThanOrEqual(4);
      expect(q.questPoints).toBeGreaterThanOrEqual(1);
      expect(q.questPoints).toBe(q.reward.questPoints);
      expect(new Set(q.steps.map((s) => s.id)).size).toBe(q.steps.length);
      for (const s of q.steps) expect(s.journal.length).toBeLessThan(90);
    }
  });

  it('references only known skills, items, and dialogues', () => {
    const skills = new Set<string>(SKILL_IDS);
    const items = new Set(KNOWN_ITEMS);
    for (const q of QUESTS) {
      expect(DIALOGUES.some((d) => d.id === q.startDialogue && d.npcId === q.startNpc)).toBe(true);
      for (const s of Object.keys(q.reward.xp ?? {})) expect(skills.has(s)).toBe(true);
      for (const r of q.requirements)
        if (r.type === 'skillLevel') expect(skills.has(r.skill)).toBe(true);
      for (const i of q.reward.items ?? []) expect(items.has(i.itemId)).toBe(true);
      for (const s of q.steps)
        if (s.condition.kind === 'hasItem') expect(items.has(s.condition.item)).toBe(true);
      for (const s of q.steps)
        if (s.condition.kind === 'skillLevel') expect(skills.has(s.condition.skill)).toBe(true);
    }
    for (const i of allIntents) {
      if (i.type === 'takeItem' || i.type === 'giveItem') expect(items.has(i.itemId)).toBe(true);
    }
    for (const d of DIALOGUES) {
      for (const n of Object.values(d.nodes)) {
        if (n.type !== 'choice') continue;
        for (const o of n.options)
          if (o.requirement?.type === 'item') expect(items.has(o.requirement.itemId)).toBe(true);
      }
    }
  });

  it('every dialogue node is reachable and every tree terminates', () => {
    for (const d of DIALOGUES) {
      const { visited } = walk(d.id);
      const live = Object.entries(d.nodes)
        .filter(([, n]) => n.type === 'say' || n.type === 'choice')
        .map(([k]) => k);
      expect([...visited].sort()).toEqual(live.sort());
    }
  });

  it.each(QUESTS.map((q) => [q.id, q] as [string, QuestDef]))(
    '%s: start dialogue reaches startQuest',
    (_id, q) => {
      const { intents } = walk(q.startDialogue);
      expect(intents).toContainEqual({ type: 'startQuest', questId: q.id });
    },
  );

  it('every flag step has a dialogue that sets the flag after taking the items', () => {
    for (const q of QUESTS) {
      for (const s of q.steps) {
        if (s.condition.kind !== 'flag') continue;
        const { intents } = walk(q.startDialogue);
        expect(intents).toContainEqual({ type: 'setFlag', flag: s.condition.flag });
        const took = intents.filter((i) => i.type === 'takeItem').length;
        expect(took).toBeGreaterThan(0);
      }
    }
  });

  it.each(QUESTS.map((q) => [q.id, q] as [string, QuestDef]))(
    '%s completes end to end',
    (_id, q) => {
      const ctx0 = fakeCtx({});
      const started = startQuest(QUESTS, createQuests(), q.id, ctx0);
      if (!started.ok) throw new Error(started.error);
      let state = started.value.state;
      const items: Record<string, number> = {};
      const flags: string[] = [];
      const emitted: string[] = [];
      for (const [i, step] of q.steps.entries()) {
        expect(state.quests[q.id]?.step).toBe(i);
        const need = satisfy(step.condition);
        Object.assign(items, need.items);
        flags.push(...need.flags);
        const r = applyEvents(QUESTS, state, need.events, fakeCtx({ items, flags }));
        state = r.state;
        emitted.push(...r.events.map((e) => e.type));
      }
      expect(state.quests[q.id]?.status).toBe('complete');
      expect(emitted.filter((t) => t === 'questCompleted')).toHaveLength(1);
      expect(state.questPoints).toBe(q.questPoints);
    },
  );

  it('the smithing quest is locked until Smithing 5', () => {
    const q = QUESTS.find((x) => x.id === 'a_blade_for_brannoc');
    expect(q?.requirements).toContainEqual({ type: 'skillLevel', skill: 'smithing', level: 5 });
  });

  describe('quest status gating', () => {
    type Status = 'notStarted' | 'inProgress' | 'complete';
    const ctxWith = (status: Status): DialogueContext => ({
      evaluate: (req) =>
        evaluateRequirement(req, {
          skillLevel: () => 99,
          itemCount: () => 99,
          questDone: () => status === 'complete',
          questStatus: () => status,
          flag: () => false,
        }),
    });
    /** Locked flag of the menu option whose text matches. */
    const locked = (dlg: string, text: string, status: Status): boolean | undefined => {
      let st = startDialogue(dlg, ctxWith(status));
      while (!st.done && currentView(st)?.choices.length === 0) st = advance(st).state;
      const v = currentView(st);
      return v?.choices.find((c) => c.text === text)?.locked;
    };
    const hidden = (dlg: string, text: string, status: Status): boolean | undefined => {
      let st = startDialogue(dlg, ctxWith(status));
      while (!st.done && currentView(st)?.choices.length === 0) st = advance(st).state;
      return currentView(st)?.choices.find((c) => c.text === text)?.hidden;
    };
    /** Original option index of the choice, to advance with. */
    const indexOf = (dlg: string, text: string, status: Status): number | undefined => {
      let st = startDialogue(dlg, ctxWith(status));
      while (!st.done && currentView(st)?.choices.length === 0) st = advance(st).state;
      return currentView(st)?.choices.find((c) => c.text === text)?.index;
    };
    const cases: [string, string, string, 'offer' | 'handIn'][] = [
      ['banker_f_greeting', 'Any odd jobs going?', 'offer', 'offer'],
      ['banker_f_greeting', 'Here are your feathers.', 'handIn', 'handIn'],
      ['banker_greeting', 'Any odd jobs going?', 'offer', 'offer'],
      ['arms_trader_greeting', 'Need a hand with any work?', 'offer', 'offer'],
      ['arms_trader_greeting', 'I have your order.', 'handIn', 'handIn'],
    ];
    it.each(cases)('%s / %s', (dlg, text, _n, kind) => {
      const open: Status = kind === 'offer' ? 'notStarted' : 'inProgress';
      const shut: Status[] =
        kind === 'offer' ? ['inProgress', 'complete'] : ['notStarted', 'complete'];
      expect(locked(dlg, text, open)).toBe(false);
      for (const st of shut) expect(locked(dlg, text, st)).toBe(true);
      // Offers vanish once started or done; hand-ins stay visible but locked.
      expect(hidden(dlg, text, open)).toBe(false);
      for (const st of shut) expect(hidden(dlg, text, st)).toBe(kind === 'offer');
    });

    it.each(cases)('%s / %s keeps its original index and advances', (dlg, text, _n, kind) => {
      const open: Status = kind === 'offer' ? 'notStarted' : 'inProgress';
      const idx = indexOf(dlg, text, open);
      expect(idx).toBeGreaterThanOrEqual(0);
      let st = startDialogue(dlg, ctxWith(open));
      while (!st.done && currentView(st)?.choices.length === 0) st = advance(st).state;
      const before = st;
      expect(advance(st, idx).state).not.toBe(before);
      // Index is the same even when the offer is hidden.
      const shutStatus: Status = kind === 'offer' ? 'complete' : 'notStarted';
      expect(indexOf(dlg, text, shutStatus)).toBe(idx);
    });
  });
});
