import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import type { Content } from '@app/registry';
import { walkTo } from '@app/game/actions';
import { attackMonster } from '@app/game/combatActions';
import { createMovementSystem } from '@app/game/systems';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const key = (p: { x: number; y: number }): string => `${p.x},${p.y}`;
const live = (g: GameState) => Object.values(g.monsters.instances).filter((m) => m.mode !== 'dead');

/** Describes the first tile shared by two entities, or null. */
function overlap(g: GameState): string | null {
  const seen = new Map<string, string>([[key(g.movement.position), 'player']]);
  for (const n of CONTENT.npcs.values()) {
    const k = key(n);
    if (seen.has(k)) return `npc ${n.spawnId} on ${seen.get(k)} at ${k}`;
    seen.set(k, `npc ${n.spawnId}`);
  }
  for (const m of live(g)) {
    const k = key(m.pos);
    if (seen.has(k)) return `${m.id} on ${seen.get(k)} at ${k}`;
    seen.set(k, m.id);
  }
  return null;
}

const warm = (seed: number): GameState =>
  step(newGame(CONTENT), { tick: 1, rng: seededRng(seed) }).state;

/** A flat open arena, no NPCs. */
const arena = (w: number, h: number): Content => ({
  ...CONTENT,
  grid: { width: w, height: h, isWalkable: (x, y) => x >= 0 && y >= 0 && x < w && y < h },
  npcs: new Map(),
});

function withMonsters(g: GameState, at: { x: number; y: number }[]): GameState {
  const ids = Object.keys(g.monsters.instances).slice(0, at.length);
  const instances = { ...g.monsters.instances };
  ids.forEach((id, i) => {
    instances[id] = { ...instances[id]!, pos: at[i]! };
  });
  return { ...g, monsters: { ...g.monsters, instances } };
}

describe('collision through the real tick', () => {
  it('no two entities share a tile at the end of any tick (200 ticks, walking + fighting)', () => {
    for (const seed of [1, 2, 3]) {
      let s = warm(seed);
      const rng = seededRng(seed + 50);
      expect(live(s).some((m) => m.defId === 'chicken')).toBe(true);
      for (let t = 2; t < 202; t++) {
        if (t % 25 === 2) {
          const c = live(s).find((m) => m.defId === 'chicken');
          if (c) s = attackMonster(s, CONTENT, c.id);
        } else if (t % 25 === 14) {
          const p = s.movement.position;
          s = walkTo(s, CONTENT, { x: p.x + ((t * 7) % 9) - 4, y: p.y + ((t * 5) % 9) - 4 });
        }
        s = step(s, { tick: t, rng }).state;
        expect(overlap(s), `seed ${seed} tick ${t}`).toBeNull();
      }
    }
  });

  it('tapping a tile occupied by a chicken walks next to it, not onto it', () => {
    const s0 = warm(1);
    const c = live(s0).find((m) => m.defId === 'chicken')!;
    let s = walkTo(s0, CONTENT, c.pos);
    const end = s.movement.path[s.movement.path.length - 1];
    expect(end).toBeDefined();
    expect(key(end!)).not.toBe(key(c.pos));
    for (let t = 2; t < 6; t++) s = step(s, { tick: t, rng: seededRng(t) }).state;
    expect(overlap(s)).toBeNull();
  });

  it('routes around a monster standing in the way', () => {
    const content = arena(9, 3);
    const g0 = withMonsters(warm(1), [{ x: 4, y: 1 }]);
    const g: GameState = { ...g0, movement: { ...g0.movement, position: { x: 0, y: 1 } } };
    let s = walkTo(g, content, { x: 8, y: 1 });
    expect(s.movement.path.some((p) => key(p) === '4,1')).toBe(false);
    const move = createMovementSystem(content);
    for (let t = 2; t < 12; t++) {
      s = move(s, { tick: t, rng: seededRng(t) }).state;
      expect(key(s.movement.position)).not.toBe('4,1');
    }
    expect(key(s.movement.position)).toBe('8,1');
  });

  it('a boxed-in player waits: position unchanged, no overlap', () => {
    const content = arena(9, 3);
    const g0 = withMonsters(warm(1), [
      { x: 3, y: 0 },
      { x: 3, y: 1 },
      { x: 3, y: 2 },
    ]);
    let s: GameState = {
      ...g0,
      movement: {
        ...g0.movement,
        position: { x: 2, y: 1 },
        path: [
          { x: 3, y: 1 },
          { x: 4, y: 1 },
        ],
      },
    };
    const move = createMovementSystem(content);
    for (let t = 2; t < 8; t++) {
      s = move(s, { tick: t, rng: seededRng(t) }).state;
      expect(key(s.movement.position)).toBe('2,1');
    }
  });
});
