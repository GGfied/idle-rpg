import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { attackMonster } from '@app/game/combatActions';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const swings = (g: GameState): number =>
  g.chat.filter((l) => /^You (hit|miss) the/.test(l.text)).length;

const nearest = (g: GameState, defId: string): string | undefined => {
  const p = g.movement.position;
  const d = (id: string): number =>
    Math.abs(g.monsters.instances[id]!.pos.x - p.x) +
    Math.abs(g.monsters.instances[id]!.pos.y - p.y);
  return Object.values(g.monsters.instances)
    .filter((m) => m.defId === defId && m.mode !== 'dead')
    .map((m) => m.id)
    .sort((a, b) => d(a) - d(b))[0];
};

/** ONE attack intent, then no input. Returns swings, whether the target died, and a trace. */
function oneTap(defId: string, seed: number, ticks = 60) {
  const rng = seededRng(seed);
  let s = step(newGame(CONTENT), { tick: 1, rng: seededRng(seed) }).state;
  const id = nearest(s, defId)!;
  s = attackMonster(s, CONTENT, id);
  const trace: string[] = [];
  let died = false;
  for (let t = 2; t < 2 + ticks; t++) {
    s = step(s, { tick: t, rng }).state;
    const m = s.monsters.instances[id]!;
    if (m.mode === 'dead') died = true;
    trace.push(
      `${t} tgt=${JSON.stringify(s.combat.target)} p=${s.movement.position.x},${s.movement.position.y} m=${m.pos.x},${m.pos.y}/${m.mode} sw=${swings(s)}`,
    );
  }
  return { n: swings(s), died, trace };
}

// Full-game step() loops (up to ~0.6 s idle each): the 5 s default flakes under load.
describe('one tap then no input', { timeout: 30_000 }, () => {
  for (const defId of ['chicken', 'cow', 'goblin']) {
    it.each([1, 2, 3, 4, 5, 6])(`${defId} seed %i keeps swinging`, (seed) => {
      const r = oneTap(defId, seed);
      // fists swing every 4 ticks; allow approach and the monster dying
      expect(r.died || r.n >= 8).toBe(true);
    });
  }
});
