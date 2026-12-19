import { describe, expect, it } from 'vitest';
import { evaluateRequirement } from '@core/contracts';
import { npcQuestMarkers } from './markers';
import { QUESTS } from './questData';
import { applyEvents, createQuests, questStatus, startQuest } from './quests';
import type { InputEvent, QuestContext, QuestDef, QuestsState } from './questTypes';

function ctxFor(state: QuestsState, flags: string[] = []): QuestContext {
  const base = {
    skillLevel: () => 99,
    itemCount: () => 0,
    flag: (f: string) => flags.includes(f),
  };
  return {
    ...base,
    evaluate: (r) =>
      evaluateRequirement(r, {
        ...base,
        questDone: (id) => questStatus(state, id) === 'complete',
        questStatus: (id) => questStatus(state, id),
      }),
  };
}

const tut = QUESTS.find((q) => q.id === 'tutorial_woodcutting') as QuestDef;

describe('npcQuestMarkers', () => {
  it('new game: village guide has a quest available', () => {
    const s = createQuests();
    expect(npcQuestMarkers(QUESTS, s, ctxFor(s))['village_guide']).toBe('available');
  });

  it('after the gather step the giver shows handIn', () => {
    const s0 = createQuests();
    const started = startQuest(QUESTS, s0, tut.id, ctxFor(s0));
    if (!started.ok) throw new Error('start');
    const chop = { type: 'itemGathered', skill: 'woodcutting' } as InputEvent;
    const mid = started.value.state;
    // still gathering: no hand-in for this quest's giver beyond other available quests
    expect(npcQuestMarkers([tut], mid, ctxFor(mid))['village_guide']).toBeUndefined();
    const s = applyEvents(QUESTS, mid, Array(5).fill(chop), ctxFor(mid)).state;
    const m = npcQuestMarkers(QUESTS, s, ctxFor(s));
    expect(m[tut.startNpc]).toBe('handIn');
  });

  it('completed quests leave no marker', () => {
    const s: QuestsState = {
      quests: Object.fromEntries(
        QUESTS.map((q) => [q.id, { status: 'complete' as const, step: 0, counters: {} }]),
      ),
      questPoints: 0,
    };
    expect(npcQuestMarkers(QUESTS, s, ctxFor(s))).toEqual({});
  });

  it('locked quests give no available marker', () => {
    const locked = QUESTS.find((q) => q.requirements.length > 0);
    if (!locked) return;
    const s = createQuests();
    const ctx = ctxFor(s);
    const blocked = { ...ctx, evaluate: () => ({ met: false, text: 'x' }) } as QuestContext;
    expect(npcQuestMarkers([locked], s, blocked)).toEqual({});
  });
});
