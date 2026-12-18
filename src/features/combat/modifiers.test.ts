import { describe, expect, it } from 'vitest';
import { makeCtx } from '@test-utils/index';
import { combineModifiers } from '@core/contracts';
import { createRng } from '@core/engine';
import type { CombatModifier, CombatProfile, TargetSource } from '@core/contracts';
import {
  HP_REGEN_INTERVAL_TICKS,
  attackRoll,
  createCombatState,
  startAttack,
  tickCombat,
  defenceRoll,
  hitChanceBetween,
  maxHit,
  tickPlayerHp,
} from './index';

const lv = (n: number) => ({ attack: n, strength: n, defence: n, hitpoints: n });
const zero = { attack: 0, defence: 0, meleeStrength: 0 };
const mods = (...m: CombatModifier[]) => combineModifiers(m);

describe('player modifiers in formulas', () => {
  it('+10% strength raises max hit where the floor changes (99: 11 -> 12)', () => {
    expect(maxHit(lv(99), zero)).toBe(11);
    expect(maxHit(lv(99), zero, mods({ id: 'a', strengthMult: 1.1 }).strengthMult)).toBe(12);
  });
  it.each([
    [10, 1.1, 11],
    [15, 1.15, 17],
    [7, 1.1, 7],
  ])('level %i x%f floors to %i before the +8', (level, mult, floored) => {
    expect(attackRoll(lv(level), zero, mult)).toBe((floored + 8) * 64);
  });
  it('+10% attack raises the hit chance', () => {
    const a: CombatProfile = { levels: lv(40), bonuses: zero, attackSpeedTicks: 4, maxHp: 40 };
    const base = hitChanceBetween(a, a);
    const boosted = hitChanceBetween(a, a, mods({ id: 'a', attackMult: 1.1 }));
    expect(boosted).toBeGreaterThan(base);
  });
  it('defence mult lowers a monster hit chance and raises the defence roll', () => {
    const monster: CombatProfile = {
      levels: lv(40),
      bonuses: zero,
      attackSpeedTicks: 4,
      maxHp: 40,
    };
    const player = { ...monster };
    const none = hitChanceBetween(monster, player);
    const prayed = hitChanceBetween(
      monster,
      player,
      undefined,
      mods({ id: 'd', defenceMult: 1.25 }),
    );
    expect(prayed).toBeLessThan(none);
    expect(defenceRoll(lv(40), zero, 1.25)).toBe((50 + 8) * 64);
  });
  it('no modifiers equals the old golden numbers', () => {
    expect(attackRoll(lv(10), { ...zero, attack: 6 })).toBe(18 * 70);
    expect(maxHit(lv(99), { ...zero, meleeStrength: 100 })).toBe(27);
    const p: CombatProfile = { levels: lv(10), bonuses: zero, attackSpeedTicks: 4, maxHp: 10 };
    expect(hitChanceBetween(p, p, mods(), mods())).toBe(hitChanceBetween(p, p));
  });
});

describe('hpRegenEveryTicks', () => {
  const steps = (m: CombatModifier[]) => {
    let s = { current: 5, regenTicks: 0 };
    for (let i = 1; i <= 100; i++) {
      s = tickPlayerHp(s, makeCtx(i), 10, m).state;
      if (s.current > 5) return i;
    }
    return -1;
  };
  it('defaults to the standard interval', () => {
    expect(steps([])).toBe(HP_REGEN_INTERVAL_TICKS);
  });
  it('a modifier overrides it', () => {
    expect(steps([{ id: 'rh', hpRegenEveryTicks: 50 }])).toBe(50);
  });
});

describe('tick wiring of ctx.playerModifiers', () => {
  const player: CombatProfile = {
    levels: { attack: 99, strength: 99, defence: 1, hitpoints: 99 },
    bonuses: { attack: 500, defence: 0, meleeStrength: 0 },
    attackSpeedTicks: 1,
    maxHp: 99,
  };
  const dummy: CombatProfile = {
    levels: lv(1),
    bonuses: { attack: -1000, defence: -64, meleeStrength: 0 },
    attackSpeedTicks: 4,
    maxHp: 1000,
  };
  const biggest = (playerModifiers?: CombatModifier[]): number => {
    const rng = createRng(3);
    const targets: TargetSource = {
      getProfile: () => dummy,
      getHp: () => 1000,
      applyDamage: () => ({ dead: false }),
      positionOf: () => ({ x: 1, y: 0 }),
      isAttackable: () => true,
    };
    let state = createCombatState(99);
    state = { ...state, session: startAttack(state.session, 'd').session };
    let best = 0;
    for (let t = 1; t <= 60; t++) {
      const r = tickCombat(state, {
        tick: t,
        rng,
        player,
        playerPosition: { x: 0, y: 0 },
        targets,
        respawn: { x: 9, y: 9 },
        playerModifiers,
      });
      state = r.state;
      for (const e of r.events) if (e.type === 'hitLanded') best = Math.max(best, e.damage);
    }
    return best;
  };
  it('strength modifier raises damage; absent modifiers keep the base cap of 11', () => {
    expect(biggest()).toBeLessThanOrEqual(11);
    expect(biggest([{ id: 's', strengthMult: 5 }])).toBeGreaterThan(11);
  });
});
