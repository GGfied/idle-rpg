import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { attackMonster } from '@app/game/combatActions';
import { swingLine } from '@app/game/combatSystems';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const rng = seededRng(3);

function withMonster(g: GameState, defId: string, pos: { x: number; y: number }) {
  const warm = step(g, { tick: 1, rng }).state;
  const inst = Object.values(warm.monsters.instances).find((m) => m.defId === defId)!;
  const placed = { ...inst, pos, home: pos, mode: 'idle' as const };
  const monsters = {
    ...warm.monsters,
    instances: { ...warm.monsters.instances, [inst.id]: placed },
  };
  return { game: { ...warm, monsters }, id: inst.id };
}

const texts = (g: GameState): string[] =>
  g.chat.filter((l) => l.kind === 'combat').map((l) => l.text);

describe('combat chat lines', () => {
  const base = newGame(CONTENT);
  const pos = { x: base.movement.position.x + 1, y: base.movement.position.y };

  it('attackMonster says "You attack the <lower-case name>." once, as kind combat', () => {
    const { game, id } = withMonster(base, 'rat', pos);
    const a = attackMonster(game, CONTENT, id);
    const b = attackMonster(a, CONTENT, id);
    expect(texts(b)).toEqual(['You attack the giant rat.']);
  });

  it('swings: dealt and received lines, plus one aggro line per engagement', () => {
    const { game, id } = withMonster(base, 'goblin', pos);
    let s = attackMonster(game, CONTENT, id);
    for (let t = 2; t < 60; t++) s = step(s, { tick: t, rng }).state;
    const lines = texts(s);
    expect(lines.filter((l) => l.startsWith('You attack'))).toHaveLength(1);
    expect(lines.filter((l) => l.includes('attacks you!'))).toHaveLength(1);
    expect(lines).toContain('The goblin attacks you!');
    expect(lines.some((l) => /^You (hit the goblin for \d+|miss the goblin)\.$/.test(l))).toBe(
      true,
    );
    expect(lines.some((l) => /^The goblin (hits you for \d+|misses you)\.$/.test(l))).toBe(true);
  });

  it('aggro start: an aggressive spider says "attacks you!" once, even after the player clicks back', () => {
    const { game, id } = withMonster(base, 'giant_spider', pos);
    let s = game;
    for (let t = 2; t < 8; t++) s = step(s, { tick: t, rng }).state;
    expect(s.monsters.instances[id]?.mode).toBe('combat');
    expect(texts(s).filter((l) => l === 'The giant spider attacks you!')).toHaveLength(1);
    s = attackMonster(s, CONTENT, id);
    for (let t = 8; t < 12; t++) s = step(s, { tick: t, rng }).state;
    expect(texts(s).filter((l) => l.endsWith('attacks you!'))).toHaveLength(1);
  });

  it('formats each swing event exactly', () => {
    const { game, id } = withMonster(base, 'giant_spider', pos);
    const P = { kind: 'player' } as const;
    const M = { kind: 'monster', id } as const;
    expect(swingLine(game, { type: 'hitLanded', attacker: P, defender: M, damage: 3 })).toBe(
      'You hit the giant spider for 3.',
    );
    expect(swingLine(game, { type: 'missed', attacker: P, defender: M })).toBe(
      'You miss the giant spider.',
    );
    expect(swingLine(game, { type: 'hitLanded', attacker: M, defender: P, damage: 2 })).toBe(
      'The giant spider hits you for 2.',
    );
    expect(swingLine(game, { type: 'missed', attacker: M, defender: P })).toBe(
      'The giant spider misses you.',
    );
  });

  it('a landed hit that rolls 0 reads as a miss', () => {
    const { game, id } = withMonster(base, 'giant_spider', pos);
    const P = { kind: 'player' } as const;
    const M = { kind: 'monster', id } as const;
    expect(swingLine(game, { type: 'hitLanded', attacker: M, defender: P, damage: 0 })).toBe(
      'The giant spider misses you.',
    );
    expect(swingLine(game, { type: 'hitLanded', attacker: P, defender: M, damage: 0 })).toBe(
      'You miss the giant spider.',
    );
  });
});
