import { describe, expect, it } from 'vitest';
import type { Point } from '@core/contracts';
import { createRng } from '@core/engine';
import { createItemRegistry } from '@core/items';
import { COMBAT_GEAR_ITEMS } from '@core/equipment';
import {
  EXTERNAL_DROP_ITEM_IDS,
  MONSTERS,
  MONSTER_BY_ID,
  MONSTER_ITEMS,
  SPAWNS,
  createMonsterTargets,
  defaultMonstersSave,
  deserializeMonsters,
  emptyMonstersState,
  isAggressiveTo,
  rollMonsterDrops,
  serializeMonsters,
  tickMonsters,
} from './index';
import type { MonsterDef, MonsterEvent, MonstersContext, MonstersState, SpawnEntry } from './index';

const tiles = (x0: number, y0: number, w: number, h: number): Point[] =>
  Array.from({ length: w * h }, (_, i) => ({ x: x0 + (i % w), y: y0 + Math.floor(i / w) }));
const ZONES: Record<string, Point[]> = { field: tiles(10, 10, 6, 6), other: tiles(40, 40, 3, 3) };

function ctxFor(tick: number, over: Partial<MonstersContext> = {}, seed = 1): MonstersContext {
  return {
    tick,
    rng: createRng(seed + tick),
    zoneTiles: (z) => ZONES[z] ?? [],
    step: (from, to) => ({
      x: from.x + Math.sign(to.x - from.x),
      y: from.y + Math.sign(to.y - from.y),
    }),
    player: null,
    ...over,
  };
}

const one = (monsterId: string, zoneId = 'field', count = 1): SpawnEntry[] => [
  { zoneId, monsterId, count },
];

function run(
  state: MonstersState,
  from: number,
  ticks: number,
  over: Partial<MonstersContext> | ((t: number) => Partial<MonstersContext>) = {},
) {
  const events: MonsterEvent[] = [];
  let s = state;
  for (let t = from; t < from + ticks; t++) {
    const r = tickMonsters(s, ctxFor(t, typeof over === 'function' ? over(t) : over));
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

const spawnOne = (monsterId: string, over: Partial<MonstersContext> = {}) => {
  const { state } = tickMonsters(
    emptyMonstersState(),
    ctxFor(0, { spawns: one(monsterId), ...over }),
  );
  return { state, inst: Object.values(state.instances)[0]! };
};

describe('definitions', () => {
  it.each(MONSTERS.map((m) => [m.id, m] as const))('%s is valid', (_id, def) => {
    expect(def.combatLevel).toBeGreaterThan(0);
    const p = def.profile;
    expect(p.maxHp).toBe(p.levels.hitpoints);
    for (const v of Object.values(p.levels)) expect(v).toBeGreaterThan(0);
    expect(p.attackSpeedTicks).toBeGreaterThan(0);
    expect(def.respawnTicks).toBeGreaterThan(0);
    expect(def.leashRadius).toBeGreaterThanOrEqual(def.wanderRadius);
    expect(def.aggressive).toBe(def.aggroRadius > 0);
    expect(def.dropTable.length).toBeGreaterThan(0);
    for (const e of def.dropTable) expect(e.weight).toBeGreaterThan(0);
    expect(def.alwaysDrops.length).toBeGreaterThan(0);
    expect(def.name).not.toBe('');
    expect(def.examine).not.toBe('');
  });

  it('ids are unique and snake_case', () => {
    expect(new Set(MONSTERS.map((m) => m.id)).size).toBe(MONSTERS.length);
    for (const m of MONSTERS) expect(m.id).toMatch(/^[a-z][a-z0-9_]*$/);
  });

  it('every dropped item id exists (own items + cooking-owned)', () => {
    const registry = createItemRegistry(MONSTER_ITEMS);
    const known = new Set([
      ...registry.all().map((i) => i.id),
      ...EXTERNAL_DROP_ITEM_IDS,
      ...COMBAT_GEAR_ITEMS.map((i) => i.id),
    ]);
    for (const def of MONSTERS) {
      for (const v of [...def.alwaysDrops, ...def.dropTable.map((e) => e.value)]) {
        if ('itemId' in v) expect(known.has(v.itemId), `${def.id}: ${v.itemId}`).toBe(true);
      }
    }
  });

  it('every spawn row references a real monster with count > 0', () => {
    for (const s of SPAWNS) {
      expect(MONSTER_BY_ID.has(s.monsterId)).toBe(true);
      expect(s.count).toBeGreaterThan(0);
    }
  });

  it('rolls drops deterministically with always-drops included', () => {
    const def = MONSTER_BY_ID.get('goblin')!;
    const a = rollMonsterDrops(createRng(5), def);
    expect(a).toEqual(rollMonsterDrops(createRng(5), def));
    expect(a.some((d) => 'itemId' in d && d.itemId === 'bones')).toBe(true);
    expect(a.some((d) => 'coins' in d)).toBe(true);
  });
});

describe('spawning', () => {
  it.each([
    ['one', 'chicken', 1],
    ['five', 'goblin', 5],
  ])('%s spawns count %i in tiles of the zone', (_n, monsterId, count) => {
    const r = tickMonsters(
      emptyMonstersState(),
      ctxFor(0, { spawns: one(monsterId, 'field', count) }),
    );
    const list = Object.values(r.state.instances);
    expect(list).toHaveLength(count);
    expect(r.events.filter((e) => e.type === 'monsterSpawned')).toHaveLength(count);
    for (const i of list) expect(ZONES.field).toContainEqual(i.pos);
  });

  it('old_grove spawns 4 hill boars on distinct free tiles within x6..13, y62..65', () => {
    const grove = tiles(6, 62, 8, 4);
    const r = tickMonsters(
      emptyMonstersState(),
      ctxFor(0, { spawns: SPAWNS, zoneTiles: (z) => (z === 'old_grove' ? grove : []) }),
    );
    const list = Object.values(r.state.instances);
    expect(list).toHaveLength(4);
    for (const i of list) {
      expect(i.defId).toBe('hill_boar');
      expect(i.pos.x).toBeGreaterThanOrEqual(6);
      expect(i.pos.x).toBeLessThanOrEqual(13);
      expect(i.pos.y).toBeGreaterThanOrEqual(62);
      expect(i.pos.y).toBeLessThanOrEqual(65);
    }
    expect(new Set(list.map((i) => `${i.pos.x},${i.pos.y}`)).size).toBe(4);
  });

  it('does not spawn in zones with no loaded tiles, then spawns when they load', () => {
    const spawns = one('rat', 'unloaded', 2);
    const a = tickMonsters(emptyMonstersState(), ctxFor(0, { spawns }));
    expect(Object.keys(a.state.instances)).toHaveLength(0);
    const b = tickMonsters(a.state, ctxFor(1, { spawns, zoneTiles: () => ZONES.field! }));
    expect(Object.keys(b.state.instances)).toHaveLength(2);
  });

  it('is deterministic for the same seed', () => {
    const go = () => run(emptyMonstersState(), 0, 30, { spawns: one('cow', 'field', 3) });
    expect(go()).toEqual(go());
  });

  it('wandering stays within the wander radius of home', () => {
    const { state } = run(emptyMonstersState(), 0, 300, { spawns: one('chicken') });
    const inst = Object.values(state.instances)[0]!;
    const def = MONSTER_BY_ID.get('chicken')!;
    expect(
      Math.max(Math.abs(inst.pos.x - inst.home.x), Math.abs(inst.pos.y - inst.home.y)),
    ).toBeLessThanOrEqual(def.wanderRadius);
  });
});

describe('aggression', () => {
  it.each([
    ['aggressive, player in range, level ok', 'wolf', 3, 20, 'aggro'],
    ['player level exactly 2x', 'wolf', 3, 40, 'aggro'],
    ['player above 2x level', 'wolf', 3, 41, 'idle'],
    ['out of aggro range', 'wolf', 9, 20, 'idle'],
    ['non-aggressive monster ignores player', 'cow', 1, 3, 'idle'],
  ])('%s', (_n, monsterId, dist, level, expected) => {
    const { state, inst } = spawnOne(monsterId);
    const player = { pos: { x: inst.pos.x + dist, y: inst.pos.y }, level };
    // freeze wandering so the distance stays exact
    const frozen = { ...state, instances: { [inst.id]: { ...inst, mode: 'idle' as const } } };
    const r = tickMonsters(frozen, {
      ...ctxFor(1, { player }),
      rng: { ...createRng(1), chance: () => false },
    });
    expect(Object.values(r.state.instances)[0]!.mode).toBe(expected);
    expect(r.events.some((e) => e.type === 'monsterAggroed')).toBe(expected === 'aggro');
  });

  it('isAggressiveTo uses the 2x rule', () => {
    const wolf = MONSTER_BY_ID.get('wolf')!;
    expect(isAggressiveTo(wolf, 40)).toBe(true);
    expect(isAggressiveTo(wolf, 41)).toBe(false);
  });

  it('chases to adjacent and enters combat once engaged; dead player stands it down', () => {
    const { state, inst } = spawnOne('wolf');
    const player = { pos: { x: inst.pos.x + 4, y: inst.pos.y }, level: 10 };
    let r = run(state, 1, 6, { player });
    const chaser = Object.values(r.state.instances)[0]!;
    expect(chaser.mode).toBe('aggro');
    expect(
      Math.max(Math.abs(chaser.pos.x - player.pos.x), Math.abs(chaser.pos.y - player.pos.y)),
    ).toBeLessThanOrEqual(1);
    r = run(r.state, 10, 1, { player, engaged: new Set([chaser.id]) });
    expect(Object.values(r.state.instances)[0]!.mode).toBe('combat');
    r = run(r.state, 11, 1, { player: { ...player, alive: false } });
    expect(Object.values(r.state.instances)[0]!.mode).toBe('returning');
  });
});

describe('leash and return', () => {
  it('beyond leash radius gives up, returns home and heals', () => {
    const { state, inst } = spawnOne('wolf');
    const def = MONSTER_BY_ID.get('wolf')!;
    const far: Point = { x: inst.home.x + def.leashRadius + 1, y: inst.home.y };
    const hurt = {
      ...state,
      instances: { [inst.id]: { ...inst, pos: far, mode: 'aggro' as const, hp: 3 } },
    };
    const player = { pos: { x: far.x + 5, y: far.y }, level: 5 };
    const first = run(hurt, 1, 1, { player });
    expect(first.events).toContainEqual({
      type: 'monsterDisengaged',
      id: inst.id,
      reason: 'leash',
    });
    expect(Object.values(first.state.instances)[0]!.mode).toBe('returning');
    const done = run(first.state, 2, def.leashRadius + 3, { player });
    const end = Object.values(done.state.instances)[0]!;
    expect(end.pos).toEqual(inst.home);
    expect(end.mode).toBe('idle');
    expect(end.hp).toBe(def.profile.maxHp);
  });
});

describe('flee (opt-in only) and targeted monsters', () => {
  const withFlee = <T>(fn: () => T): T => {
    const bandit = MONSTER_BY_ID.get('bandit')!;
    (MONSTER_BY_ID as Map<string, MonsterDef>).set('bandit', { ...bandit, fleeHpPercent: 20 });
    try {
      return fn();
    } finally {
      (MONSTER_BY_ID as Map<string, MonsterDef>).set('bandit', bandit);
    }
  };
  const hurtCombat = (monsterId: string, hp: number, pos?: Point) => {
    const { state, inst } = spawnOne(monsterId);
    const at = pos ?? inst.pos;
    const hurt = {
      ...state,
      instances: { [inst.id]: { ...inst, pos: at, mode: 'combat' as const, hp } },
    };
    return { hurt, inst, at };
  };

  it('no shipped monster flees by default', () => {
    for (const d of MONSTER_BY_ID.values()) expect(d.fleeHpPercent).toBe(0);
  });

  it('an opted-in, untargeted monster flees at low HP, moving at most every other tick', () => {
    withFlee(() => {
      const { hurt, inst } = hurtCombat('bandit', 8);
      const player = { pos: { x: inst.pos.x + 1, y: inst.pos.y }, level: 20 };
      const a = run(hurt, 1, 1, { player });
      expect(a.events).toContainEqual({ type: 'monsterDisengaged', id: inst.id, reason: 'flee' });
      const b = run(a.state, 2, 4, { player: { ...player, pos: inst.pos } });
      const moves = b.events.filter((e) => e.type === 'monsterMoved').length;
      expect(moves).toBeLessThanOrEqual(2);
    });
  });

  it('a targeted monster at low HP never flees even if its def opts in', () => {
    withFlee(() => {
      const { hurt, inst } = hurtCombat('bandit', 2);
      const player = { pos: { x: inst.pos.x + 1, y: inst.pos.y }, level: 20 };
      const r = run(hurt, 1, 12, { player, engaged: new Set([inst.id]) });
      const end = Object.values(r.state.instances)[0]!;
      expect(end.mode).toBe('combat');
      expect(end.pos).toEqual(inst.pos);
      expect(end.hp).toBe(2);
    });
  });

  it('a targeted chicken at low HP stays in combat and stays put', () => {
    const { hurt, inst } = hurtCombat('chicken', 1);
    const player = { pos: { x: inst.pos.x + 1, y: inst.pos.y }, level: 3 };
    const r = run(hurt, 1, 12, { player, engaged: new Set([inst.id]) });
    const end = Object.values(r.state.instances)[0]!;
    expect(end.mode).toBe('combat');
    expect(end.pos).toEqual(inst.pos);
    expect(end.hp).toBe(1);
  });

  it('a targeted monster dragged past its leash keeps fighting; untargeted returns home', () => {
    const def = MONSTER_BY_ID.get('chicken')!;
    const { state, inst } = spawnOne('chicken');
    const far: Point = { x: inst.home.x + def.leashRadius + 2, y: inst.home.y };
    const mk = (mode: 'combat' | 'returning') => ({
      ...state,
      instances: { [inst.id]: { ...inst, pos: far, mode, hp: 1 } },
    });
    const player = { pos: { x: far.x + 1, y: far.y }, level: 3 };
    const fought = run(mk('combat'), 1, 6, { player, engaged: new Set([inst.id]) });
    const f = Object.values(fought.state.instances)[0]!;
    expect(f.mode).toBe('combat');
    expect(f.hp).toBe(1);
    expect(fought.events.some((e) => e.type === 'monsterDisengaged')).toBe(false);
    // a returning monster that gets targeted again turns and fights without healing
    const turned = run(mk('returning'), 1, 3, { player, engaged: new Set([inst.id]) });
    const t = Object.values(turned.state.instances)[0]!;
    expect(t.mode).toBe('combat');
    expect(t.hp).toBe(1);
    expect(t.pos).toEqual(far);
    const loose = run(mk('combat'), 1, 1, { player });
    expect(Object.values(loose.state.instances)[0]!.mode).toBe('returning');
  });
});

describe('TargetSource, death and respawn', () => {
  const setup = (monsterId = 'goblin') => {
    const { state, inst } = spawnOne(monsterId);
    let current = state;
    const targets = createMonsterTargets({ get: () => current, set: (s) => (current = s) });
    return { targets, inst, get: () => current };
  };

  it('exposes profile, hp and position; applyDamage reports dead only on the killing hit', () => {
    const { targets, inst } = setup();
    const def = MONSTER_BY_ID.get('goblin')!;
    expect(targets.getProfile(inst.id)).toBe(def.profile);
    expect(targets.getHp(inst.id)).toBe(def.profile.maxHp);
    expect(targets.positionOf(inst.id)).toEqual(inst.pos);
    expect(targets.isAttackable(inst.id)).toBe(true);
    expect(targets.applyDamage(inst.id, 5)).toEqual({ dead: false });
    expect(targets.getHp(inst.id)).toBe(def.profile.maxHp - 5);
    expect(targets.applyDamage(inst.id, 999)).toEqual({ dead: true });
    expect(targets.isAttackable(inst.id)).toBe(false);
    expect(targets.applyDamage(inst.id, 1)).toEqual({ dead: false });
    expect(targets.getProfile('nope')).toBeUndefined();
    expect(targets.isAttackable('nope')).toBe(false);
  });

  it('damage pulls an idle monster into combat', () => {
    const { targets, inst, get } = setup('cow');
    targets.applyDamage(inst.id, 1);
    expect(get().instances[inst.id]!.mode).toBe('combat');
  });

  it('death emits monsterDied once, then respawns after respawnTicks at a zone tile', () => {
    const { targets, inst, get } = setup();
    const def = MONSTER_BY_ID.get('goblin')!;
    targets.applyDamage(inst.id, 999);
    const died = run(get(), 10, 1);
    expect(died.events).toEqual([
      expect.objectContaining({
        type: 'monsterDied',
        id: inst.id,
        defId: 'goblin',
        pos: inst.pos,
        dropTable: def.dropTable,
      }),
    ]);
    const before = run(died.state, 11, def.respawnTicks - 1);
    expect(before.events).toEqual([]);
    expect(Object.values(before.state.instances)[0]!.mode).toBe('dead');
    const after = run(before.state, 10 + def.respawnTicks, 1);
    expect(after.events).toHaveLength(1);
    expect(after.events[0]).toMatchObject({ type: 'monsterRespawned', id: inst.id });
    const back = Object.values(after.state.instances)[0]!;
    expect(back.mode).toBe('idle');
    expect(back.hp).toBe(def.profile.maxHp);
    expect(ZONES.field).toContainEqual(back.pos);
  });
});

describe('save slice', () => {
  it('defaults to all alive and rejects garbage', () => {
    expect(defaultMonstersSave()).toEqual({ v: 1, dead: {} });
    for (const bad of [null, 5, 'x', {}, { v: 2, dead: {} }, { v: 1, dead: null }]) {
      expect(deserializeMonsters(bad)).toEqual(emptyMonstersState());
    }
    const s = deserializeMonsters({ v: 1, dead: { a: 5, b: -1, c: 'x', d: NaN } });
    expect(s.pendingDead).toEqual({ a: 5 });
  });

  it('round-trips dead slots with remaining ticks and respawns on time', () => {
    const spawns = one('goblin', 'field', 2);
    const first = tickMonsters(emptyMonstersState(), ctxFor(0, { spawns }));
    const id = Object.keys(first.state.instances)[0]!;
    const dead = {
      ...first.state,
      instances: {
        ...first.state.instances,
        [id]: { ...first.state.instances[id]!, mode: 'dead' as const, respawnAt: 50 },
      },
    };
    const saved = serializeMonsters(dead, 40);
    expect(saved).toEqual({ v: 1, dead: { [id]: 10 } });
    const loaded = deserializeMonsters(JSON.parse(JSON.stringify(saved)));
    const t0 = tickMonsters(loaded, ctxFor(100, { spawns }));
    expect(t0.state.instances[id]!.mode).toBe('dead');
    expect(t0.events).toEqual([expect.objectContaining({ type: 'monsterSpawned' })]);
    const r = run(t0.state, 101, 10, { spawns });
    expect(r.events.filter((e) => e.type === 'monsterRespawned')).toHaveLength(1);
    expect(r.state.instances[id]!.mode).toBe('idle');
  });

  it('rare gear drop rates match the documented table over a seeded roll', () => {
    const N = 40000;
    const rates: [string, string, number][] = [
      ['goblin', 'bronze_dagger', 1 / 40],
      ['bandit', 'iron_mace', 1 / 50],
      ['skeleton', 'iron_platelegs', 1 / 60],
      ['skeleton', 'steel_helm', 1 / 200],
      ['wolf', 'leather_boots', 1 / 30],
      ['hill_boar', 'leather_hood', 1 / 30],
      ['chicken', 'bronze_dagger', 0],
      ['cow', 'leather_hood', 0],
    ];
    for (const [id, itemId, p] of rates) {
      const def = MONSTERS.find((m) => m.id === id)!;
      const rng = createRng(77);
      let hits = 0;
      for (let n = 0; n < N; n++) {
        if (rollMonsterDrops(rng, def).some((d) => 'itemId' in d && d.itemId === itemId)) hits++;
      }
      const exp = p * N;
      expect(Math.abs(hits - exp), `${id} ${itemId}: ${hits}`).toBeLessThanOrEqual(
        exp === 0 ? 0 : 5 * Math.sqrt(exp) + 1,
      );
    }
  });
});

describe('collision', () => {
  const key = (p: Point) => `${p.x},${p.y}`;
  const alive = (s: MonstersState) => Object.values(s.instances).filter((m) => m.mode !== 'dead');

  it('never stacks monsters while wandering in a crowded zone', () => {
    const small = tiles(10, 10, 4, 4);
    const over = { spawns: one('chicken', 'field', 10), zoneTiles: () => small };
    let s = tickMonsters(emptyMonstersState(), ctxFor(0, over)).state;
    expect(new Set(alive(s).map((m) => key(m.pos))).size).toBe(10);
    for (let t = 1; t < 300; t++) {
      s = tickMonsters(s, ctxFor(t, over)).state;
      expect(new Set(alive(s).map((m) => key(m.pos))).size).toBe(alive(s).length);
    }
  });

  it('spawns avoid blocked tiles and the player', () => {
    const blocked = tiles(10, 10, 6, 6).slice(0, 33);
    const player = { pos: { x: 15, y: 15 }, level: 1 };
    const over = { spawns: one('chicken', 'field', 2), blocked, player };
    const s = tickMonsters(emptyMonstersState(), ctxFor(0, over)).state;
    const keys = alive(s).map((m) => key(m.pos));
    expect(keys).toHaveLength(2);
    for (const k of keys) {
      expect(blocked.map(key)).not.toContain(k);
      expect(k).not.toBe('15,15');
    }
  });

  it('does not spawn when the zone is full', () => {
    const s = tickMonsters(
      emptyMonstersState(),
      ctxFor(0, { spawns: one('chicken'), blocked: tiles(10, 10, 6, 6) }),
    ).state;
    expect(Object.keys(s.instances)).toHaveLength(0);
  });

  it.each([
    [
      { x: 14, y: 14 },
      { x: 15, y: 15 },
    ],
    [
      { x: 10, y: 15 },
      { x: 15, y: 15 },
    ],
    [
      { x: 12, y: 10 },
      { x: 13, y: 13 },
    ],
  ])('aggro monster from %j ends orthogonally adjacent, never on the player', (start, ppos) => {
    const { state } = spawnOne('wolf', { zoneTiles: () => [start] });
    const player = { pos: ppos, level: 1 };
    let s = state;
    for (let t = 1; t < 30; t++) {
      s = tickMonsters(s, ctxFor(t, { player })).state;
      const m = Object.values(s.instances)[0]!;
      expect(key(m.pos)).not.toBe(key(ppos));
    }
    const m = Object.values(s.instances)[0]!;
    expect(Math.abs(m.pos.x - ppos.x) + Math.abs(m.pos.y - ppos.y)).toBe(1);
  });

  it('a diagonal monster steps to an orthogonal tile', () => {
    const { state } = spawnOne('wolf', { zoneTiles: () => [{ x: 14, y: 14 }] });
    const player = { pos: { x: 15, y: 15 }, level: 1 };
    let s = tickMonsters(state, ctxFor(1, { player })).state; // notices
    s = tickMonsters(s, ctxFor(2, { player })).state;
    const m = Object.values(s.instances)[0]!;
    expect(Math.abs(m.pos.x - 15) + Math.abs(m.pos.y - 15)).toBe(1);
  });

  it('waits when every approach tile is blocked', () => {
    const { state } = spawnOne('wolf', { zoneTiles: () => [{ x: 12, y: 12 }] });
    const player = { pos: { x: 15, y: 15 }, level: 1 };
    const blocked = [
      { x: 15, y: 14 },
      { x: 14, y: 15 },
      { x: 16, y: 15 },
      { x: 15, y: 16 },
    ];
    let s = state;
    for (let t = 1; t < 15; t++) s = tickMonsters(s, ctxFor(t, { player, blocked })).state;
    const m = Object.values(s.instances)[0]!;
    expect(blocked.map(key)).not.toContain(key(m.pos));
    expect(key(m.pos)).not.toBe('15,15');
  });
});
