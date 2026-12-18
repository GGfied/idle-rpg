import { describe, expect, it } from 'vitest';
import type { CombatProfile, Point, TargetSource } from '@core/contracts';
import { createRng } from '@core/engine';
import {
  attackRoll,
  createCombatState,
  createSession,
  defenceRoll,
  deserializeSession,
  hitChance,
  isAdjacent,
  maxHit,
  monsterEngages,
  playerProfile,
  rollDrops,
  serializeSession,
  startAttack,
  stopAttack,
  tickCombat,
} from './index';
import type { CombatEvent, CombatState, CombatTickContext } from './index';

const zero = { attack: 0, defence: 0, meleeStrength: 0 };
const lv = (n: number) => ({ attack: n, strength: n, defence: n, hitpoints: n });

describe('formulas', () => {
  it.each([
    [1, 0, 1],
    [1, 10, 1],
    [99, 0, 12],
    [60, 80, 12 + 0 + 0],
  ])('maxHit level %i bonus %i', (level, bonus, _x) => {
    const expected = Math.floor(0.5 + ((level + 8) * (bonus + 64)) / 640);
    expect(maxHit(lv(level), { ...zero, meleeStrength: bonus })).toBe(expected);
  });
  it('known max hits', () => {
    expect(maxHit(lv(1), zero)).toBe(1);
    expect(maxHit(lv(99), zero)).toBe(11);
    expect(maxHit(lv(99), { ...zero, meleeStrength: 100 })).toBe(27);
  });
  it('rolls', () => {
    expect(attackRoll(lv(10), { ...zero, attack: 6 })).toBe(18 * 70);
    expect(defenceRoll(lv(10), zero)).toBe(18 * 64);
  });
  it.each([
    [100, 100, 100 / 202],
    [200, 100, 1 - 102 / 402],
    [50, 100, 50 / 202],
  ])('hitChance %i vs %i', (a, d, p) => expect(hitChance(a, d)).toBeCloseTo(p, 10));
  it('hit chance stays within [0, 1)', () => {
    for (const [a, d] of [
      [0, 0],
      [1, 1e6],
      [1e6, 1],
      [5, 5],
    ] as const) {
      const p = hitChance(a, d);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(1);
    }
  });
  it('fists attack every 4 ticks', () => {
    expect(playerProfile(lv(1), zero).attackSpeedTicks).toBe(4);
    expect(playerProfile(lv(1), zero, 5).attackSpeedTicks).toBe(5);
  });
  it('adjacency has no diagonals', () => {
    expect(isAdjacent({ x: 1, y: 1 }, { x: 2, y: 1 })).toBe(true);
    expect(isAdjacent({ x: 1, y: 1 }, { x: 2, y: 2 })).toBe(false);
    expect(isAdjacent({ x: 1, y: 1 }, { x: 1, y: 1 })).toBe(false);
  });
});

// A near-certain hit so tests need no luck: huge attacker vs level-1 defender.
const strong: CombatProfile = {
  levels: { attack: 99, strength: 99, defence: 1, hitpoints: 99 },
  bonuses: { attack: 500, defence: 0, meleeStrength: 0 },
  attackSpeedTicks: 4,
  maxHp: 99,
};
const weak: CombatProfile = {
  levels: lv(1),
  bonuses: { attack: -1000, defence: -64, meleeStrength: 0 },
  attackSpeedTicks: 4,
  maxHp: 10,
};

function fakeTargets(hp: Record<string, number>, pos: Record<string, Point>, profile = weak) {
  const src: TargetSource = {
    getProfile: (id) => (id in hp ? profile : undefined),
    getHp: (id) => hp[id],
    applyDamage: (id, n) => {
      hp[id] = Math.max(0, hp[id]! - n);
      return { dead: hp[id] === 0 };
    },
    positionOf: (id) => pos[id],
    isAttackable: (id) => (hp[id] ?? 0) > 0,
  };
  return src;
}

const ctxFor = (over: Partial<CombatTickContext>): CombatTickContext => ({
  tick: 1,
  rng: createRng(7),
  player: strong,
  playerPosition: { x: 0, y: 0 },
  targets: fakeTargets({}, {}),
  respawn: { x: 9, y: 9 },
  ...over,
});

describe('player attacks', () => {
  it('out of range emits needsApproach with the target position', () => {
    const targets = fakeTargets({ g1: 5 }, { g1: { x: 4, y: 0 } });
    let s = createCombatState(99);
    s = { ...s, session: startAttack(s.session, 'g1').session };
    const r = tickCombat(s, ctxFor({ targets }));
    expect(r.events).toEqual([{ type: 'needsApproach', target: 'g1', position: { x: 4, y: 0 } }]);
    expect(targets.getHp('g1')).toBe(5);
  });

  it('startAttack emits attackStarted once', () => {
    const a = startAttack(createSession(), 'g1');
    expect(a.events).toEqual([
      {
        type: 'attackStarted',
        attacker: { kind: 'player' },
        defender: { kind: 'monster', id: 'g1' },
      },
    ]);
    expect(startAttack(a.session, 'g1').events).toEqual([]);
  });

  it('applies damage, grants xp, kills, rolls loot, honours attack speed', () => {
    const hp = { g1: 1 };
    const targets = fakeTargets(hp, { g1: { x: 1, y: 0 } });
    const dropsOf = () => ({
      always: [{ itemId: 'bones', quantity: 1 }],
      table: [{ weight: 1, value: { coins: [5, 5] as const } }],
    });
    let s: CombatState = createCombatState(99);
    s = { ...s, session: startAttack(s.session, 'g1').session };
    // Loop until a hit with damage lands (seeded, so deterministic).
    const all: { t: number; e: CombatEvent }[] = [];
    const rng = createRng(3);
    for (let t = 1; t < 40 && hp.g1 > 0; t++) {
      const r = tickCombat(s, ctxFor({ tick: t, rng, targets, dropsOf }));
      s = r.state;
      all.push(...r.events.map((e) => ({ t, e })));
    }
    expect(hp.g1).toBe(0);
    const swings = all
      .filter(({ e }) => e.type === 'hitLanded' || e.type === 'missed')
      .map((x) => x.t);
    for (let i = 1; i < swings.length; i++)
      expect(swings[i]! - swings[i - 1]!).toBeGreaterThanOrEqual(4);
    const types = all.map(({ e }) => e.type);
    expect(types).toContain('targetDied');
    const dmg = all.reduce((n, { e }) => n + (e.type === 'hitLanded' ? e.damage : 0), 0);
    const xp = (skill: string) =>
      all.reduce((n, { e }) => n + (e.type === 'xpGranted' && e.skill === skill ? e.amount : 0), 0);
    expect(xp('strength')).toBeCloseTo(dmg * 4, 5);
    expect(xp('hitpoints')).toBeCloseTo(dmg * (4 / 3), 1);
    const loot = all.find(({ e }) => e.type === 'lootDropped')!.e as { drops: unknown[] };
    expect(loot.drops).toEqual([{ itemId: 'bones', quantity: 1 }, { coins: 5 }]);
    expect(s.session.target).toBeNull();
  });

  it('replays identically from the same seed', () => {
    const run = () => {
      const hp = { g1: 40 };
      const targets = fakeTargets(
        hp,
        { g1: { x: 1, y: 0 } },
        { ...weak, bonuses: zero, levels: lv(20) },
      );
      let s = createCombatState(30);
      s = { ...s, session: monsterEngages(startAttack(s.session, 'g1').session, 'g1', 1).session };
      const rng = createRng(99);
      const log: unknown[] = [];
      for (let t = 1; t <= 60; t++) {
        const r = tickCombat(
          s,
          ctxFor({ tick: t, rng, targets, player: { ...strong, maxHp: 30 } }),
        );
        s = r.state;
        log.push(r.events);
      }
      return JSON.stringify([log, hp]);
    };
    expect(run()).toBe(run());
  });
});

describe('monsters and death', () => {
  const hitter: CombatProfile = {
    levels: lv(99),
    bonuses: { attack: 500, defence: 0, meleeStrength: 200 },
    attackSpeedTicks: 4,
    maxHp: 50,
  };
  const frail: CombatProfile = {
    ...weak,
    levels: lv(1),
    bonuses: { attack: 0, defence: -64, meleeStrength: 0 },
    maxHp: 5,
  };

  it('player auto-retaliates against an engaged monster', () => {
    const hp = { m: 100 };
    const targets = fakeTargets(hp, { m: { x: 1, y: 0 } }, weak);
    const s0 = createCombatState(99);
    const { session } = monsterEngages(s0.session, 'm', 1);
    const r = tickCombat({ ...s0, session }, ctxFor({ targets }));
    expect(r.state.session.target).toBe('m');
  });

  it('death: respawn at point, full HP, combat cleared', () => {
    const targets = fakeTargets({ m: 10 }, { m: { x: 1, y: 0 } }, hitter);
    const s0 = createCombatState(5);
    const session = monsterEngages(startAttack(s0.session, 'm').session, 'm', 1).session;
    const r = tickCombat(
      { session, hp: { current: 1, regenTicks: 0 } },
      ctxFor({ player: { ...frail, maxHp: 5 }, targets, rng: createRng(1) }),
    );
    const types = r.events.map((e) => e.type);
    expect(types).toContain('playerDied');
    expect(r.events.at(-1)).toEqual({ type: 'playerRespawned', position: { x: 9, y: 9 } });
    expect(r.state.hp.current).toBe(5);
    expect(r.state.session).toEqual(createSession());
  });

  it('0 HP at tick start respawns without a swing', () => {
    const r = tickCombat(
      { session: createSession(), hp: { current: 0, regenTicks: 0 } },
      ctxFor({ player: { ...frail, maxHp: 5 } }),
    );
    expect(r.events.map((e) => e.type)).toEqual(['playerDied', 'playerRespawned']);
    expect(r.state.hp.current).toBe(5);
  });

  it('a monster killed this tick does not swing back; overkill is fine', () => {
    const hp = { m: 1 };
    const targets = fakeTargets(
      hp,
      { m: { x: 1, y: 0 } },
      { ...hitter, levels: lv(1), bonuses: zero },
    );
    const s0 = createCombatState(99);
    const session = monsterEngages(startAttack(s0.session, 'm').session, 'm', 1).session;
    const r = tickCombat({ ...s0, session }, ctxFor({ targets, rng: createRng(5) }));
    const kinds = r.events.filter((e) => e.type === 'hitLanded' || e.type === 'missed');
    expect(r.events.some((e) => e.type === 'targetDied')).toBe(true);
    expect(kinds.every((e) => 'attacker' in e && e.attacker.kind === 'player')).toBe(true);
    expect(r.state.hp.current).toBe(99);
  });
});

describe('drops', () => {
  it('always drops plus one weighted roll; rates within tolerance', () => {
    const rng = createRng(11);
    const drops = {
      always: [{ itemId: 'bones', quantity: 1 }],
      table: [
        { weight: 1, value: { itemId: 'rare', quantity: 1 } },
        { weight: 3, value: { nothing: true as const } },
      ],
    };
    let rare = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const d = rollDrops(rng, drops);
      expect(d[0]).toEqual({ itemId: 'bones', quantity: 1 });
      if (d.length === 2) rare++;
    }
    expect(rare / n).toBeGreaterThan(0.235);
    expect(rare / n).toBeLessThan(0.265);
  });
});

describe('save', () => {
  it('round-trips and rejects junk', () => {
    const s = { target: 'a', playerNextAttack: 5, engaged: { a: 3 } };
    const r = deserializeSession(JSON.parse(JSON.stringify(serializeSession(s))));
    expect(r.ok && r.value).toEqual(s);
    for (const bad of [
      null,
      5,
      { target: 1, playerNextAttack: 0, engaged: {} },
      { target: null, playerNextAttack: -1, engaged: {} },
      { target: null, playerNextAttack: 0, engaged: { a: 'x' } },
    ]) {
      expect(deserializeSession(bad).ok).toBe(false);
    }
  });
});

describe('walking away (playerMoving)', () => {
  const setup = () => {
    const hp = { m: 100 };
    const targets = fakeTargets(hp, { m: { x: 1, y: 0 } }, weak);
    const s0 = createCombatState(99);
    const engaged = monsterEngages(s0.session, 'm', 1).session;
    const walked = stopAttack({ ...engaged, target: 'm' });
    return { targets, state: { ...s0, session: walked } as CombatState };
  };

  it('no retarget and no approach while moving, for many ticks', () => {
    const { targets, state } = setup();
    let s = state;
    for (let t = 1; t <= 10; t++) {
      const r = tickCombat(s, ctxFor({ tick: t, targets, playerMoving: true }));
      expect(r.state.session.target).toBeNull();
      expect(r.events.some((e) => e.type === 'needsApproach')).toBe(false);
      expect(r.events.some((e) => e.type === 'hitLanded' && e.attacker.kind === 'player')).toBe(
        false,
      );
      s = r.state;
    }
    expect(Object.keys(s.session.engaged)).toEqual(['m']);
  });

  it('monsters still swing at the player while walking away', () => {
    const { targets, state } = setup();
    const events = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((t) => {
      const r = tickCombat(state, ctxFor({ tick: t, targets, playerMoving: true }));
      return r.events;
    });
    expect(events.some((e) => 'attacker' in e && e.attacker.kind === 'monster')).toBe(true);
  });

  it('retaliates once the player has stopped', () => {
    const { targets, state } = setup();
    const moving = tickCombat(state, ctxFor({ tick: 1, targets, playerMoving: true }));
    const r = tickCombat(moving.state, ctxFor({ tick: 2, targets, playerMoving: false }));
    expect(r.state.session.target).toBe('m');
  });

  it('explicit attack still targets and approaches while moving', () => {
    const targets = fakeTargets({ g: 5 }, { g: { x: 4, y: 0 } });
    const s0 = createCombatState(99);
    const s = { ...s0, session: startAttack(s0.session, 'g').session };
    const r = tickCombat(s, ctxFor({ targets, playerMoving: true }));
    expect(r.state.session.target).toBe('g');
    expect(r.events.some((e) => e.type === 'needsApproach')).toBe(true);
  });
});
