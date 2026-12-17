import type { Point, TickResult } from '@core/contracts';
import { depleteNode, tickNode } from '@core/skills';
import { MONSTER_BY_ID, SPAWNS } from './data';
import type {
  MonsterDef,
  MonsterEvent,
  MonsterInstance,
  MonstersContext,
  MonstersState,
} from './types';

/** Ticks a fleeing monster runs before it gives up and heads home. */
export const FLEE_TICKS = 8;
/** Chance per idle tick that a wandering monster picks a new destination. */
export const WANDER_CHANCE = 0.12;

export const emptyMonstersState = (): MonstersState => ({ instances: {}, pendingDead: {} });

export const chebyshev = (a: Point, b: Point): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** OSRS rule: monsters ignore players whose level is above 2x the monster's level. */
export function isAggressiveTo(def: MonsterDef, playerLevel: number): boolean {
  return def.aggressive && playerLevel < 2 * def.combatLevel + 1;
}

export function defOf(inst: MonsterInstance): MonsterDef {
  const def = MONSTER_BY_ID.get(inst.defId);
  if (!def) throw new Error(`Unknown monster def "${inst.defId}"`);
  return def;
}

function spawnSlots(spawns: readonly { zoneId: string; monsterId: string; count: number }[]) {
  return spawns.flatMap((s) =>
    Array.from({ length: s.count }, (_, i) => ({
      id: `${s.zoneId}/${s.monsterId}/${i}`,
      zoneId: s.zoneId,
      monsterId: s.monsterId,
    })),
  );
}

/** Advance every monster one tick. Emits events only; combat and movement act on them. */
export function tickMonsters(
  state: MonstersState,
  ctx: MonstersContext,
): TickResult<MonstersState, MonsterEvent> {
  const events: MonsterEvent[] = [];
  const instances: Record<string, MonsterInstance> = { ...state.instances };
  const pendingDead: Record<string, number> = { ...state.pendingDead };

  // Spawn missing slots, only where the zone's tiles are loaded.
  for (const slot of spawnSlots(ctx.spawns ?? SPAWNS)) {
    if (instances[slot.id]) continue;
    const def = MONSTER_BY_ID.get(slot.monsterId);
    const tiles = ctx.zoneTiles(slot.zoneId);
    if (!def || tiles.length === 0) continue;
    const pos = tiles[ctx.rng.int(0, tiles.length - 1)]!;
    const base: MonsterInstance = {
      id: slot.id,
      defId: def.id,
      zoneId: slot.zoneId,
      pos,
      home: pos,
      hp: def.profile.maxHp,
      mode: 'idle',
      dest: null,
      fleeUntil: null,
      respawnAt: null,
    };
    const remaining = pendingDead[slot.id];
    if (remaining !== undefined) {
      delete pendingDead[slot.id];
      instances[slot.id] = {
        ...base,
        hp: 0,
        mode: 'dead',
        respawnAt: depleteNode(ctx.tick, remaining).respawnAt,
      };
    } else {
      instances[slot.id] = base;
      events.push({ type: 'monsterSpawned', id: slot.id, defId: def.id, pos });
    }
  }

  for (const id of Object.keys(instances).sort()) {
    instances[id] = stepInstance(instances[id]!, ctx, events);
  }
  return { state: { instances, pendingDead }, events };
}

function stepInstance(
  inst: MonsterInstance,
  ctx: MonstersContext,
  events: MonsterEvent[],
): MonsterInstance {
  const def = defOf(inst);
  if (inst.mode === 'dead') return stepDead(inst, def, ctx, events);

  const player = ctx.player && ctx.player.alive !== false ? ctx.player : null;
  const engaged = ctx.engaged?.has(inst.id) ?? false;
  let m = inst;

  const moveTo = (to: Point | null): void => {
    if (to && !samePoint(to, m.pos)) {
      events.push({ type: 'monsterMoved', id: m.id, from: m.pos, to });
      m = { ...m, pos: to };
    }
  };
  const disengage = (reason: 'leash' | 'flee'): void => {
    events.push({ type: 'monsterDisengaged', id: m.id, reason });
  };

  // Leash: chasing or fighting too far from home -> give up.
  if ((m.mode === 'aggro' || m.mode === 'combat') && chebyshev(m.pos, m.home) > def.leashRadius) {
    disengage('leash');
    return { ...m, mode: 'returning', dest: null };
  }

  switch (m.mode) {
    case 'idle':
    case 'wander': {
      if (engaged) return { ...m, mode: 'combat', dest: null };
      if (player && def.aggressive) {
        const near = chebyshev(m.pos, player.pos) <= def.aggroRadius;
        if (near && isAggressiveTo(def, player.level)) {
          events.push({ type: 'monsterAggroed', id: m.id, defId: m.defId, pos: m.pos });
          return { ...m, mode: 'aggro', dest: null };
        }
      }
      if (m.mode === 'idle') {
        if (def.wanderRadius > 0 && ctx.rng.chance(WANDER_CHANCE)) {
          const r = def.wanderRadius;
          const dest = {
            x: m.home.x + ctx.rng.int(-r, r),
            y: m.home.y + ctx.rng.int(-r, r),
          };
          if (!samePoint(dest, m.pos)) m = { ...m, mode: 'wander', dest };
        }
        return m;
      }
      // wander: walk toward dest, never outside the wander radius of home
      const dest = m.dest;
      if (!dest || samePoint(dest, m.pos)) return { ...m, mode: 'idle', dest: null };
      const next = ctx.step(m.pos, dest);
      if (next && chebyshev(next, m.home) <= def.wanderRadius) moveTo(next);
      else return { ...m, mode: 'idle', dest: null };
      return m;
    }
    case 'aggro': {
      if (!player) return { ...m, mode: 'returning' };
      if (engaged) return { ...m, mode: 'combat' };
      if (chebyshev(m.pos, player.pos) > 1) moveTo(ctx.step(m.pos, player.pos));
      return m;
    }
    case 'combat': {
      if (!player) return { ...m, mode: 'returning' };
      if (def.fleeHpPercent > 0 && m.hp * 100 <= def.fleeHpPercent * def.profile.maxHp) {
        disengage('flee');
        return { ...m, mode: 'flee', fleeUntil: ctx.tick + FLEE_TICKS };
      }
      if (!engaged) return { ...m, mode: 'aggro' };
      if (chebyshev(m.pos, player.pos) > 1) moveTo(ctx.step(m.pos, player.pos));
      return m;
    }
    case 'flee': {
      if (!player || (m.fleeUntil !== null && ctx.tick >= m.fleeUntil)) {
        return { ...m, mode: 'returning', fleeUntil: null };
      }
      const away = {
        x: m.pos.x + Math.sign(m.pos.x - player.pos.x),
        y: m.pos.y + Math.sign(m.pos.y - player.pos.y),
      };
      moveTo(ctx.step(m.pos, away));
      return m;
    }
    case 'returning': {
      if (samePoint(m.pos, m.home)) {
        return { ...m, mode: 'idle', hp: def.profile.maxHp, dest: null };
      }
      moveTo(ctx.step(m.pos, m.home));
      return m;
    }
    default:
      return m;
  }
}

function stepDead(
  inst: MonsterInstance,
  def: MonsterDef,
  ctx: MonstersContext,
  events: MonsterEvent[],
): MonsterInstance {
  if (inst.respawnAt === null) {
    // Combat just killed it: announce once, start the respawn timer.
    events.push({
      type: 'monsterDied',
      id: inst.id,
      defId: inst.defId,
      pos: inst.pos,
      dropTable: def.dropTable,
      alwaysDrops: def.alwaysDrops,
    });
    return { ...inst, respawnAt: depleteNode(ctx.tick, def.respawnTicks).respawnAt };
  }
  const { respawned } = tickNode({ respawnAt: inst.respawnAt }, ctx.tick);
  if (!respawned) return inst;
  const tiles = ctx.zoneTiles(inst.zoneId);
  if (tiles.length === 0) return inst; // zone not loaded: wait
  const pos = tiles[ctx.rng.int(0, tiles.length - 1)]!;
  events.push({ type: 'monsterRespawned', id: inst.id, defId: inst.defId, pos });
  return {
    ...inst,
    pos,
    home: pos,
    hp: def.profile.maxHp,
    mode: 'idle',
    dest: null,
    fleeUntil: null,
    respawnAt: null,
  };
}
