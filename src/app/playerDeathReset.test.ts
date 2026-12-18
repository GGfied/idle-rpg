import { describe, expect, it } from 'vitest';
import { seededRng } from '@test-utils/index';
import { RESPAWN_POINT } from '@features/world';
import { CONTENT } from '@app/registry';
import { attackMonster } from '@app/game/combatActions';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const rng = seededRng(5);

describe('player death ends the fight', { timeout: 30_000 }, () => {
  it('respawn: no target, no engaged, no path, stands still, monster goes home', () => {
    const base = newGame(CONTENT);
    const spot = { x: RESPAWN_POINT.x + 3, y: RESPAWN_POINT.y };
    const warm = step(
      { ...base, movement: { ...base.movement, position: spot } },
      { tick: 1, rng },
    ).state;
    const inst = Object.values(warm.monsters.instances).find((m) => m.defId === 'goblin')!;
    const pos = { x: spot.x + 1, y: spot.y };
    const placed = { ...inst, pos, home: pos, mode: 'idle' as const };
    let s: GameState = {
      ...warm,
      monsters: { ...warm.monsters, instances: { ...warm.monsters.instances, [inst.id]: placed } },
    };
    s = attackMonster(s, CONTENT, inst.id);
    let tick = 2;
    s = step(s, { tick: tick++, rng }).state;
    expect(s.combat.target).toBe(inst.id);
    s = { ...s, hp: { ...s.hp, current: 0 } };
    // Move the monster off home so "returns toward home" is observable.
    const away = { x: pos.x + 2, y: pos.y };
    s = {
      ...s,
      monsters: {
        ...s.monsters,
        instances: {
          ...s.monsters.instances,
          [inst.id]: { ...s.monsters.instances[inst.id]!, pos: away },
        },
      },
    };
    const chatLen = s.chat.length;
    const events: string[] = [];
    let r = step(s, { tick: tick++, rng });
    r.events.forEach((e) => events.push(e.type));
    s = r.state;
    expect(events).toContain('playerRespawned');
    expect(s.combat.target).toBeNull();
    expect(s.combat.engaged).toEqual({});
    expect(s.movement.path).toEqual([]);
    expect(s.movement.position).toEqual(RESPAWN_POINT);
    const afterDeath = s.chat.length;
    expect(afterDeath).toBeGreaterThan(chatLen);
    const distHome = () =>
      Math.max(
        Math.abs(s.monsters.instances[inst.id]!.pos.x - pos.x),
        Math.abs(s.monsters.instances[inst.id]!.pos.y - pos.y),
      );
    const startDist = distHome();
    let closest = startDist;
    for (let i = 0; i < 20; i++) {
      r = step(s, { tick: tick++, rng });
      s = r.state;
      expect(s.movement.position).toEqual(RESPAWN_POINT);
      closest = Math.min(closest, distHome());
      // Once it is home again an aggressive monster may legitimately re-aggro; until then, no fight.
      if (s.monsters.instances[inst.id]!.mode === 'returning') expect(s.combat.target).toBeNull();
    }
    expect(s.chat.slice(afterDeath).some((l) => /^You (hit|miss)/.test(l.text))).toBe(false);
    // Once home it may wander (idle -> wander), so check it got closer at some point, not where it ended.
    expect(closest).toBeLessThan(startDist);
  });
});
