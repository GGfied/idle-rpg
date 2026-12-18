import { describe, expect, it } from 'vitest';
import { evaluateRequirement } from '@core/contracts';
import { DIALOGUES } from './data';
import { QUESTS } from './questData';
import { applyEvents, createQuests, questJournal, questStatus, startQuest } from './quests';
import type { InputEvent, QuestContext, QuestsState } from './questTypes';

const ids = (qs: typeof QUESTS) => qs.map((q) => q.id);
const tutorials = QUESTS.filter((q) => q.tutorial);
const story = ['tracks_in_the_woods', 'raiders_at_the_farm', 'the_camp_leader'];

/** Context whose requirement evaluator reads the real quest state. */
function ctxFor(
  state: QuestsState,
  items: Record<string, number> = {},
  flags: string[] = [],
): QuestContext {
  const ctx: QuestContext = {
    itemCount: (i) => items[i] ?? 0,
    skillLevel: () => 99,
    flag: (f) => flags.includes(f),
    evaluate: (r) =>
      evaluateRequirement(r, {
        skillLevel: () => 99,
        itemCount: (i) => items[i] ?? 0,
        questDone: (id) => questStatus(state, id) === 'complete',
        questStatus: (id) => questStatus(state, id),
        flag: (f) => flags.includes(f),
      }),
  };
  return ctx;
}

function finish(state: QuestsState, id: string): QuestsState {
  const def = QUESTS.find((q) => q.id === id);
  if (!def) throw new Error(id);
  const started = startQuest(QUESTS, state, id, ctxFor(state));
  if (!started.ok) throw new Error(`${id}: ${started.error}`);
  let s = started.value.state;
  const items: Record<string, number> = {};
  for (const step of def.steps) {
    const c = step.condition;
    let events: InputEvent[] = [];
    if (c.kind === 'event')
      events = Array.from({ length: c.count }, () => ({ type: c.type, ...c.where }) as InputEvent);
    if (c.kind === 'talkedTo') events = [{ type: 'npcTalkedTo', npc: c.npc } as InputEvent];
    if (c.kind === 'hasItem') items[c.item] = c.qty;
    s = applyEvents(QUESTS, s, events, ctxFor(s, items)).state;
  }
  return s;
}

describe('tutorial + storyline quests', () => {
  it('has seven tutorials, one quest point each, flagged tutorial', () => {
    expect(tutorials).toHaveLength(7);
    for (const q of tutorials) {
      expect(q.questPoints).toBe(1);
      expect(q.requirements).toEqual([]);
      expect(q.reward.coins).toBeGreaterThan(0);
      expect(Object.keys(q.reward.xp ?? {}).length).toBeGreaterThan(0);
      expect(q.reward.items?.length).toBeGreaterThan(0);
    }
  });

  it('every giver has a dialogue with that npc id', () => {
    for (const q of [...tutorials, ...QUESTS.filter((x) => story.includes(x.id))])
      expect(DIALOGUES.some((d) => d.id === q.startDialogue && d.npcId === q.startNpc)).toBe(true);
  });

  it.each(ids(tutorials))('%s completes and grants a quest point', (id) => {
    const s = finish(createQuests(), id);
    expect(questStatus(s, id)).toBe('complete');
    expect(s.questPoints).toBe(1);
  });

  it('storyline is enforced in order', () => {
    let s = createQuests();
    for (const t of ['tutorial_combat', 'tutorial_cooking', 'tutorial_prayer']) s = finish(s, t);
    // All tutorials done, yet later chapters stay locked until the earlier one is complete.
    expect(startQuest(QUESTS, s, 'raiders_at_the_farm', ctxFor(s)).ok).toBe(false);
    expect(startQuest(QUESTS, s, 'the_camp_leader', ctxFor(s)).ok).toBe(false);
    s = finish(s, 'tracks_in_the_woods');
    expect(startQuest(QUESTS, s, 'the_camp_leader', ctxFor(s)).ok).toBe(false);
    s = finish(s, 'raiders_at_the_farm');
    s = finish(s, 'the_camp_leader');
    expect(story.every((id) => questStatus(s, id) === 'complete')).toBe(true);
  });

  it('journal shows locked text for chained quests until the previous one is done', () => {
    const entry = (s: QuestsState, id: string) =>
      questJournal(QUESTS, s, ctxFor(s)).find((e) => e.id === id);
    const s0 = createQuests();
    expect(entry(s0, 'raiders_at_the_farm')?.status).toBe('locked');
    expect(entry(s0, 'raiders_at_the_farm')?.requirementTexts.join(' ')).toContain(
      'Tracks in the Woods',
    );
    let s = finish(s0, 'tutorial_combat');
    s = finish(s, 'tracks_in_the_woods');
    s = finish(s, 'tutorial_cooking');
    expect(entry(s, 'raiders_at_the_farm')?.status).toBe('notStarted');
  });

  it('unlock ids and flags are emitted by the storyline', () => {
    const all = QUESTS.filter((q) => story.includes(q.id)).flatMap((q) => q.reward.unlocks ?? []);
    expect(all).toEqual(['unlock:shop_veteran_stock']);
    const camp = QUESTS.find((q) => q.id === 'the_camp_leader')?.reward;
    expect(camp?.flags).toContain('story_camp_leader_beaten');
    expect(camp?.items?.map((i) => i.itemId)).toContain('steel_kiteshield');
    expect(camp?.coins).toBeGreaterThanOrEqual(300);
  });
});
