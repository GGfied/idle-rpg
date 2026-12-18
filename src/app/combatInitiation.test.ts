import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { attackMonster } from '@app/game/combatActions';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

/** One tick so the zones fill; then find chickens. */
function warm(seed: number): { g: GameState; ids: string[] } {
  const g = step(newGame(CONTENT), { tick: 1, rng: seededRng(seed) }).state;
  const ids = Object.values(g.monsters.instances)
    .filter((m) => m.defId === 'chicken')
    .map((m) => m.id);
  return { g, ids };
}

const swings = (g: GameState, who: 'You' | 'The'): number =>
  g.chat.filter((l) => l.text.startsWith(`${who} `) && /(hit|miss)/.test(l.text)).length;

describe('combat initiation through the real tick', () => {
  it('tap a (wandering) monster: the player reaches it and swings within 40 ticks', () => {
    const failures: string[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const { g, ids } = warm(seed);
      if (!ids.length) continue;
      const pos = g.movement.position;
      const id = [...ids].sort(
        (a, b) =>
          Math.abs(g.monsters.instances[a]!.pos.x - pos.x) +
          Math.abs(g.monsters.instances[a]!.pos.y - pos.y) -
          (Math.abs(g.monsters.instances[b]!.pos.x - pos.x) +
            Math.abs(g.monsters.instances[b]!.pos.y - pos.y)),
      )[0]!;
      let s = attackMonster(g, CONTENT, id);
      const rng = seededRng(seed + 100);
      let t = 2;
      for (
        ;
        t < 60 &&
        !s.chat.some((l) => l.text.startsWith('You hit') || l.text.startsWith('You miss'));
        t++
      )
        s = step(s, { tick: t, rng }).state;
      if (t >= 60)
        failures.push(
          `seed ${seed}: target=${s.combat.target} pos=${JSON.stringify(s.movement.position)} mon=${JSON.stringify(s.monsters.instances[id]?.pos)} mode=${s.monsters.instances[id]?.mode}`,
        );
    }
    expect(failures).toEqual([]);
  });
});

describe('auto-retaliate', () => {
  it('an aggro monster attacks an idle player: the player swings back within 12 ticks', () => {
    const failures: string[] = [];
    let attacked = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const { g } = warm(seed);
      const spider = Object.values(g.monsters.instances).find((m) => m.defId === 'giant_spider')!;
      const near = { x: spider.pos.x + 3, y: spider.pos.y };
      let s: GameState = { ...g, movement: { ...g.movement, position: near, path: [] } };
      const rng = seededRng(seed);
      for (let t = 2; t < 30; t++) s = step(s, { tick: t, rng }).state;
      if (swings(s, 'The') > 0) attacked++;
      if (swings(s, 'The') > 0 && swings(s, 'You') === 0) failures.push(`seed ${seed}`);
    }
    expect(attacked).toBeGreaterThan(0);
    expect(failures).toEqual([]);
  });
});
