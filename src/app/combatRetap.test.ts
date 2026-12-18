import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { attackMonster } from '@app/game/combatActions';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const mine = (g: GameState): number =>
  g.chat.filter((l) => /^You (hit|miss) the/.test(l.text)).length;

const warm = (seed: number): GameState =>
  step(newGame(CONTENT), { tick: 1, rng: seededRng(seed) }).state;

const nearestChicken = (g: GameState): string => {
  const p = g.movement.position;
  const d = (id: string): number =>
    Math.abs(g.monsters.instances[id]!.pos.x - p.x) +
    Math.abs(g.monsters.instances[id]!.pos.y - p.y);
  return Object.values(g.monsters.instances)
    .filter((m) => m.defId === 'chicken' && m.mode !== 'dead')
    .map((m) => m.id)
    .sort((a, b) => d(a) - d(b))[0]!;
};

/** Tap `id` now and every `every` ticks for `ticks` ticks; returns the player's swing lines. */
function fight(g: GameState, id: string, every: number, ticks: number, seed: number): number {
  const rng = seededRng(seed);
  let s = g;
  for (let t = 2; t < 2 + ticks; t++) {
    if ((t - 2) % every === 0) s = attackMonster(s, CONTENT, id);
    s = step(s, { tick: t, rng }).state;
  }
  return mine(s);
}

// Full-game step() loops: ~1.2 s idle for seed 4, so the 5 s default flakes on a loaded 2-core box.
const SLOW = 30_000;

describe('re-tapping the monster being fought', { timeout: SLOW }, () => {
  it.each([1, 2, 3, 4, 5, 6])('seed %i: tap every 2 ticks still swings at attack speed', (seed) => {
    const g = warm(seed);
    const id = nearestChicken(g);
    // 60 ticks, fists swing every 4 ticks; allow approach + a chicken dying (kills end the fight).
    const tapped = fight(g, id, 2, 60, seed + 9);
    const once = fight(g, id, 1000, 60, seed + 9);
    expect(tapped).toBeGreaterThanOrEqual(once);
    expect(tapped).toBeGreaterThanOrEqual(3);
  });

  it('diagonal start: the player reaches an orthogonal tile and swings', () => {
    for (const seed of [1, 2, 3]) {
      const g = warm(seed);
      const id = nearestChicken(g);
      const m = g.monsters.instances[id]!.pos;
      const s0: GameState = {
        ...g,
        movement: { ...g.movement, position: { x: m.x + 1, y: m.y + 1 }, path: [] },
      };
      expect(fight(s0, id, 2, 40, seed)).toBeGreaterThanOrEqual(2);
    }
  });

  it('crowded: chickens on every side tile but one still allows swings', () => {
    for (const seed of [1, 2, 3]) {
      const g = warm(seed);
      const chickens = Object.values(g.monsters.instances).filter((m) => m.defId === 'chicken');
      const c = chickens[0]!.pos;
      const spots = [
        { x: c.x + 1, y: c.y },
        { x: c.x - 1, y: c.y },
        { x: c.x, y: c.y + 1 },
      ];
      const instances = { ...g.monsters.instances };
      spots.forEach((p, i) => {
        const o = chickens[i + 1];
        if (o) instances[o.id] = { ...o, pos: p };
      });
      const s0: GameState = {
        ...g,
        monsters: { ...g.monsters, instances },
        movement: { ...g.movement, position: { x: c.x + 3, y: c.y + 3 }, path: [] },
      };
      expect(fight(s0, chickens[0]!.id, 2, 60, seed)).toBeGreaterThanOrEqual(2);
    }
  });
});
