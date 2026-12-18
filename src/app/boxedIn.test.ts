import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import type { Content } from '@app/registry';
import { BOXED_IN, createMovementSystem } from '@app/game/systems';
import { newGame } from '@app/game/newGame';
import type { GameState } from '@app/game/types';

/** A 1-wide corridor along y=1 with an NPC in it: every route to the far end is blocked. */
const corridor: Content = {
  ...CONTENT,
  grid: { width: 9, height: 3, isWalkable: (x, y) => y === 1 && x >= 0 && x < 9 },
  npcs: new Map([
    ['blocker', { spawnId: 'blocker', npcId: 'x', x: 4, y: 1, facing: 'south' } as never],
  ]),
};

const start = (): GameState => {
  const g = newGame(CONTENT);
  return {
    ...g,
    chat: [],
    movement: {
      ...g.movement,
      position: { x: 2, y: 1 },
      path: [
        { x: 3, y: 1 },
        { x: 4, y: 1 },
        { x: 5, y: 1 },
        { x: 6, y: 1 },
      ],
      destination: { x: 6, y: 1 },
    },
  };
};

const says = (g: GameState): number => g.chat.filter((l) => l.text === BOXED_IN).length;

describe('boxed in', () => {
  it('says it once while blocked, not every tick, and again after a new attempt', () => {
    const sys = createMovementSystem(corridor);
    let g = start();
    for (let t = 1; t <= 12; t++) {
      g = sys(g, { tick: t, rng: seededRng(1) }).state;
    }
    expect(g.movement.position).toEqual({ x: 3, y: 1 });
    expect(says(g)).toBe(1);
    // walk away to a free tile: resets
    g = { ...g, movement: { ...g.movement, path: [{ x: 2, y: 1 }], destination: { x: 2, y: 1 } } };
    g = sys(g, { tick: 13, rng: seededRng(1) }).state;
    expect(g.movement.position).toEqual({ x: 2, y: 1 });
    g = {
      ...g,
      movement: {
        ...g.movement,
        path: [
          { x: 3, y: 1 },
          { x: 4, y: 1 },
          { x: 5, y: 1 },
        ],
      },
    };
    for (let t = 14; t <= 24; t++) g = sys(g, { tick: t, rng: seededRng(1) }).state;
    expect(says(g)).toBe(2);
  });
});
