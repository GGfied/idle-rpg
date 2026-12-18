import { describe, expect, it } from 'vitest';
import { QUESTS, startQuest } from '@features/story';
import { CONTENT } from '@app/registry';
import { newGame } from '@app/game/newGame';
import { questContext } from '@app/game/quests';
import { progressChanged } from '@app/game/saveTrigger';
import { createAppStore } from '@app/store';
import type { AppEvent } from '@app/registry';

const fresh = () => createAppStore(newGame(CONTENT));

describe('goals and achievements in the store', () => {
  it('a new game points at the Village Guide / tutorial quests', () => {
    const goals = fresh().getState().goals;
    expect(goals.length).toBeGreaterThan(0);
    expect(goals.length).toBeLessThanOrEqual(3);
    expect(goals[0]!.title).toMatch(/Village Guide|tutorial|Talk|Learn|Start/i);
  });

  it('after starting tutorial_woodcutting its step is the top goal', () => {
    const store = fresh();
    const g = store.getState().game;
    const r = startQuest(QUESTS, g.quests, 'tutorial_woodcutting', questContext(g, CONTENT));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    store.getState().setGame({ ...g, quests: r.value.state });
    const top = store.getState().goals[0]!;
    expect(top.kind).toBe('quest');
    expect(top.id).toContain('tutorial_woodcutting');
  });

  it('pin and dismiss change goals and live in game.goals (saved)', () => {
    const store = fresh();
    const [a, b] = store.getState().goals;
    store.getState().pinGoal(b!.id);
    expect(store.getState().game.goals.pinned).toBe(b!.id);
    expect(store.getState().goals[0]!.id).toBe(b!.id);
    store.getState().dismissGoal(b!.id);
    expect(store.getState().game.goals.dismissed).toContain(b!.id);
    expect(store.getState().goals.map((x) => x.id)).not.toContain(b!.id);
    expect(a).toBeDefined();
  });

  it('focusHint: quests and skill open tabs; an npc pings its tile and says so', () => {
    const store = fresh();
    store.getState().focusHint('quests');
    expect(store.getState().tab).toBe('quests');
    store.getState().focusHint('mining');
    expect(store.getState().tab).toBe('skills');
    const npc = [...CONTENT.npcs.values()].find((n) => n.npcId === 'village_guide')!;
    store.getState().focusHint('village_guide');
    expect(store.getState().hintPing).toMatchObject({ id: 1, x: npc.x, y: npc.y });
    expect(store.getState().game.chat.at(-1)!.text).toMatch(/Look for .* here\./);
    store.getState().focusHint('nobody_at_all');
    expect(store.getState().hintPing!.id).toBe(1);
  });

  it('achievementsView is memoised and selectTitle persists in the slice', () => {
    const store = fresh();
    const v = store.getState().achievementsView;
    store.getState().say('hi');
    expect(store.getState().achievementsView).toBe(v);
    const g = store.getState().game;
    store.getState().setGame({
      ...g,
      achievements: { ...g.achievements, titles: ['Lumberjack'] },
    });
    store.getState().selectTitle('Lumberjack');
    expect(store.getState().game.achievements.selectedTitle).toBe('Lumberjack');
    expect(store.getState().achievementsView.selectedTitle).toBe('Lumberjack');
    store.getState().selectTitle('Nope');
    expect(store.getState().game.achievements.selectedTitle).toBe('Lumberjack');
  });

  it('achievementUnlocked events queue a notice; dismiss shifts the head', () => {
    const store = fresh();
    const ev = (id: string) => ({ type: 'achievementUnlocked', id }) as unknown as AppEvent;
    store.getState().noteEvents([ev('a'), ev('b')]);
    const q = store.getState().achievementQueue;
    expect(q.map((n) => n.achievementId)).toEqual(['a', 'b']);
    expect(q[1]!.id).toBeGreaterThan(q[0]!.id);
    store.getState().dismissAchievement();
    expect(store.getState().achievementQueue.map((n) => n.achievementId)).toEqual(['b']);
  });

  it('quest and achievement changes trigger a save', () => {
    const g = newGame(CONTENT);
    expect(progressChanged(g, { ...g, quests: { ...g.quests } })).toBe(true);
    expect(progressChanged(g, { ...g, achievements: { ...g.achievements } })).toBe(true);
  });
});
