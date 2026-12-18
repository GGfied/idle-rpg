import { combineModifiers } from '@core/contracts';
import type { CombatantRef, Point } from '@core/contracts';
import { err, ok } from '@core/utils';
import type { Result } from '@core/utils';
import { XP_PER_DAMAGE } from './data';
import { rollDrops } from './drops';
import { rollSwing } from './formulas';
import { createPlayerHp, damage, isDead } from './logic';
import type { CombatEvent, CombatSession, CombatState, CombatTickContext } from './types';

const PLAYER: CombatantRef = { kind: 'player' };
const monster = (id: string): CombatantRef => ({ kind: 'monster', id });

export const createSession = (): CombatSession => ({
  target: null,
  playerNextAttack: 0,
  engaged: {},
});

export const createCombatState = (maxHp: number): CombatState => ({
  session: createSession(),
  hp: createPlayerHp(maxHp),
});

/** OSRS melee needs an orthogonally adjacent tile: no diagonals. */
export const isAdjacent = (a: Point, b: Point): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** Player picks a target (click). Emits attackStarted when it is a new target. */
export function startAttack(
  session: CombatSession,
  monsterId: string,
): { session: CombatSession; events: CombatEvent[] } {
  if (session.target === monsterId) return { session, events: [] };
  return {
    session: { ...session, target: monsterId },
    events: [{ type: 'attackStarted', attacker: PLAYER, defender: monster(monsterId) }],
  };
}

/** Player walks away / cancels. */
export const stopAttack = (session: CombatSession): CombatSession =>
  session.target === null ? session : { ...session, target: null };

/** A monster (aggro decided by `monsters`) starts attacking the player; it swings from `tick`. */
export function monsterEngages(
  session: CombatSession,
  monsterId: string,
  tick: number,
): { session: CombatSession; events: CombatEvent[] } {
  if (Object.hasOwn(session.engaged, monsterId)) return { session, events: [] };
  return {
    session: { ...session, engaged: { ...session.engaged, [monsterId]: tick } },
    events: [{ type: 'attackStarted', attacker: monster(monsterId), defender: PLAYER }],
  };
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * One tick. Order: dead-player respawn, retaliation, player swing, monster swings.
 * A monster the player kills this tick does not swing back; a player killed by a
 * later swing dies in the same tick (both deaths can be reported).
 */
export function tick(
  state: CombatState,
  ctx: CombatTickContext,
): { state: CombatState; events: CombatEvent[] } {
  const events: CombatEvent[] = [];
  let { session, hp } = state;
  const { targets, player, rng } = ctx;
  const mods = combineModifiers(ctx.playerModifiers ?? []);

  const die = (): { state: CombatState; events: CombatEvent[] } => {
    events.push({ type: 'playerDied' }, { type: 'playerRespawned', position: ctx.respawn });
    return {
      state: { session: createSession(), hp: createPlayerHp(player.maxHp) },
      events,
    };
  };
  if (isDead(hp)) return die();

  // Drop engaged monsters that are gone or no longer attackable.
  const engaged: Record<string, number> = {};
  for (const id of Object.keys(session.engaged)) {
    if (targets.isAttackable(id)) engaged[id] = session.engaged[id]!;
  }
  session = { ...session, engaged };

  // Auto-retaliate when idle and not walking a player-chosen path (OSRS: walking away is respected).
  if (session.target === null && !ctx.playerMoving) {
    const first = Object.keys(engaged)[0];
    if (first !== undefined) session = { ...session, target: first };
  }

  // Player swing.
  const tid = session.target;
  if (tid !== null) {
    const profile = targets.getProfile(tid);
    const pos = targets.positionOf(tid);
    if (!targets.isAttackable(tid) || !profile || !pos) {
      events.push({ type: 'targetLost', target: tid });
      session = { ...session, target: null };
    } else if (!isAdjacent(ctx.playerPosition, pos)) {
      events.push({ type: 'needsApproach', target: tid, position: pos });
    } else if (ctx.tick >= session.playerNextAttack) {
      session = { ...session, playerNextAttack: ctx.tick + player.attackSpeedTicks };
      const swing = rollSwing(rng, player, profile, mods);
      if (!swing.hit) {
        events.push({ type: 'missed', attacker: PLAYER, defender: monster(tid) });
      } else {
        const { dead } = targets.applyDamage(tid, swing.damage);
        events.push({
          type: 'hitLanded',
          attacker: PLAYER,
          defender: monster(tid),
          damage: swing.damage,
        });
        const sx = round2(swing.damage * XP_PER_DAMAGE.strength);
        const hx = round2(swing.damage * XP_PER_DAMAGE.hitpoints);
        if (sx > 0)
          events.push({ type: 'xpGranted', skill: 'strength', amount: sx, source: 'combat' });
        if (hx > 0)
          events.push({ type: 'xpGranted', skill: 'hitpoints', amount: hx, source: 'combat' });
        if (dead) {
          events.push({ type: 'targetDied', target: tid });
          const drops = ctx.dropsOf?.(tid);
          if (drops)
            events.push({
              type: 'lootDropped',
              target: tid,
              position: pos,
              drops: rollDrops(rng, drops),
            });
          const rest = { ...session.engaged };
          delete rest[tid];
          session = { ...session, target: null, engaged: rest };
        }
      }
    }
  }

  // Monster swings (insertion order = deterministic).
  for (const id of Object.keys(session.engaged)) {
    if (ctx.tick < session.engaged[id]!) continue;
    const profile = targets.getProfile(id);
    const pos = targets.positionOf(id);
    if (!profile || !pos || !isAdjacent(ctx.playerPosition, pos)) continue;
    session = {
      ...session,
      engaged: { ...session.engaged, [id]: ctx.tick + profile.attackSpeedTicks },
    };
    const swing = rollSwing(rng, profile, player, undefined, mods);
    if (!swing.hit) {
      events.push({ type: 'missed', attacker: monster(id), defender: PLAYER });
      continue;
    }
    events.push({
      type: 'hitLanded',
      attacker: monster(id),
      defender: PLAYER,
      damage: swing.damage,
    });
    hp = damage(hp, swing.damage, player.maxHp);
    if (isDead(hp)) return die();
  }
  return { state: { session, hp }, events };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isTick = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

export const serializeSession = (s: CombatSession): unknown => ({
  target: s.target,
  playerNextAttack: s.playerNextAttack,
  engaged: { ...s.engaged },
});

/** Validate untrusted save data; builds fresh objects. Unknown shapes fail (caller uses defaultValue). */
export function deserializeSession(data: unknown): Result<CombatSession, string> {
  if (!isRecord(data)) return err('combat: bad shape');
  const { target, playerNextAttack, engaged } = data;
  if (target !== null && typeof target !== 'string') return err('combat: bad target');
  if (!isTick(playerNextAttack)) return err('combat: bad playerNextAttack');
  if (!isRecord(engaged)) return err('combat: bad engaged');
  const out: Record<string, number> = {};
  for (const k of Object.getOwnPropertyNames(engaged)) {
    const v = engaged[k];
    if (!isTick(v) || k === '__proto__') return err('combat: bad engaged entry');
    out[k] = v;
  }
  return ok({ target, playerNextAttack, engaged: out });
}

/** Save slice default. */
export const COMBAT_SESSION_DEFAULT: CombatSession = createSession();
