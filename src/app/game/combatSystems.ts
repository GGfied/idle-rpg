/** Tick systems for monsters and melee combat, plus applying combat events to the game. */
import type { CombatProfile, Tile } from '@core/contracts';
import type { System } from '@core/engine';
import { COMBAT_GEAR, totalBonuses, weaponSpeed } from '@core/equipment';
import { dropGroundItem } from '@core/items';
import { combatLevel, getLevel } from '@core/progression';
import { monsterEngages, playerProfile, tickCombat } from '@features/combat';
import { activeModifiers } from '@features/skills/prayer';
import { clearPrayers } from '@app/game/prayer';
import type { CombatEvent, CombatSession } from '@features/combat';
import { add } from '@features/economy';
import { npcTiles, occupancyFor } from '@app/game/occupancy';
import { MONSTER_BY_ID, createMonsterTargets, tickMonsters } from '@features/monsters';
import type { MonsterEvent } from '@features/monsters';
import { clearPath, findPath, findPathToAdjacent, isAdjacentTo, setPath } from '@features/movement';
import { RESPAWN_POINT, zoneTiles } from '@features/world';
import { addChat, addCombatChat, addImportantChat } from '@app/game/chat';
import { cancelActions } from '@app/game/cancel';
import { grantXp } from '@app/game/systems';
import type { AppEvent, Content } from '@app/registry';
import type { GameMonsters, GameState } from '@app/game/types';

const STEP_SEARCH_NODES = 300;

/** The player's melee profile: skill levels + worn gear bonuses + the weapon's speed (fists 4). */
export function playerCombatProfile(
  g: Pick<GameState, 'progression' | 'equipment'>,
): CombatProfile {
  const lv = (s: 'attack' | 'strength' | 'defence' | 'hitpoints'): number =>
    getLevel(g.progression, s);
  return playerProfile(
    {
      attack: lv('attack'),
      strength: lv('strength'),
      defence: lv('defence'),
      hitpoints: lv('hitpoints'),
    },
    totalBonuses(g.equipment, COMBAT_GEAR),
    weaponSpeed(g.equipment, COMBAT_GEAR),
  );
}

/** Lower-case display name of a monster instance. */
export const monsterName = (g: GameState, id: string): string => {
  const inst = g.monsters.instances[id];
  return (inst && MONSTER_BY_ID.get(inst.defId)?.name.toLowerCase()) ?? 'monster';
};

/** Ids the player is fighting or being fought by (what `monsters` needs as `engaged`). */
export const engagedIds = (c: CombatSession): Set<string> =>
  new Set([...Object.keys(c.engaged), ...(c.target ? [c.target] : [])]);

function withoutEngaged(c: CombatSession, id: string): CombatSession {
  const engaged = { ...c.engaged };
  delete engaged[id];
  return { ...c, engaged, target: c.target === id ? null : c.target };
}

/** Monsters: spawn, wander, aggro, chase, respawn; then fold aggro/disengage into the fight. */
export function createMonstersSystem(content: Content): System<GameState, AppEvent> {
  const step = (from: Tile, to: Tile): Tile | null =>
    findPath(content.grid, from, to, { maxNodes: STEP_SEARCH_NODES })?.[0] ?? null;
  return (state, ctx) => {
    const r = tickMonsters(state.monsters, {
      ...ctx,
      zoneTiles,
      step,
      player: { pos: state.movement.position, level: combatLevel(state.progression), alive: true },
      engaged: engagedIds(state.combat),
      blocked: npcTiles(content),
    });
    let combat = state.combat;
    let chat = state;
    for (const e of r.events) {
      if (e.type === 'monsterAggroed') {
        const m = monsterEngages(combat, e.id, ctx.tick);
        if (m.events.length)
          chat = addCombatChat(chat, `The ${monsterName(state, e.id)} attacks you!`);
        combat = m.session;
      } else if (e.type === 'monsterDisengaged') combat = withoutEngaged(combat, e.id);
    }
    const monsters: GameMonsters = { ...r.state, tick: ctx.tick };
    return { state: { ...chat, monsters, combat }, events: r.events as MonsterEvent[] };
  };
}

/** One combat tick over the live monsters, then every resulting event applied to the game. */
export function createCombatSystem(content: Content): System<GameState, AppEvent> {
  return (input, ctx) => {
    let monsters = input.monsters;
    const targets = createMonsterTargets({
      get: () => monsters,
      set: (m) => {
        monsters = { ...m, tick: monsters.tick };
      },
    });
    const r = tickCombat(
      { session: input.combat, hp: input.hp },
      {
        tick: ctx.tick,
        rng: ctx.rng,
        player: playerCombatProfile(input),
        playerModifiers: activeModifiers(input.activePrayers),
        playerPosition: input.movement.position,
        playerMoving: isWalkingAway(input),
        targets,
        respawn: RESPAWN_POINT,
        dropsOf: (id) => {
          const def = MONSTER_BY_ID.get(monsters.instances[id]?.defId ?? '');
          return def && { always: def.alwaysDrops, table: def.dropTable };
        },
      },
    );
    let state: GameState = { ...input, combat: r.state.session, hp: r.state.hp, monsters };
    const out: AppEvent[] = [];
    for (const e of r.events) state = applyCombatEvent(state, e, content, ctx.tick, out);
    state = engageRetaliators(state, ctx.tick);
    return { state, events: [...r.events, ...out] };
  };
}

/**
 * True while the player follows a path they chose: a pending/active path with no combat target.
 * Combat approach steps always come with a target, so they never count.
 */
export const isWalkingAway = (g: Pick<GameState, 'movement' | 'combat'>): boolean =>
  g.combat.target === null && (g.movement.path.length > 0 || g.movement.destination !== undefined);

/** A monster the player hit wakes up in `combat` mode: make it fight back. */
function engageRetaliators(state: GameState, tick: number): GameState {
  let combat = state.combat;
  let s = state;
  for (const inst of Object.values(state.monsters.instances)) {
    if (inst.mode !== 'combat') continue;
    const m = monsterEngages(combat, inst.id, tick);
    if (m.events.length) s = addCombatChat(s, `The ${monsterName(state, inst.id)} attacks you!`);
    combat = m.session;
  }
  return combat === state.combat ? state : { ...s, combat };
}

type Swing = Extract<CombatEvent, { type: 'hitLanded' | 'missed' }>;

/** "You hit the goblin for 3." / "The goblin misses you." */
export function swingLine(g: GameState, e: Swing): string {
  // A landed hit that rolls 0 reads as a miss (OSRS blue 0).
  const hit = e.type === 'hitLanded' && e.damage > 0;
  if (e.attacker.kind === 'player') {
    const who = e.defender.kind === 'monster' ? monsterName(g, e.defender.id) : 'monster';
    return hit ? `You hit the ${who} for ${e.damage}.` : `You miss the ${who}.`;
  }
  const who = e.attacker.kind === 'monster' ? monsterName(g, e.attacker.id) : 'monster';
  return hit ? `The ${who} hits you for ${e.damage}.` : `The ${who} misses you.`;
}

function applyCombatEvent(
  state: GameState,
  e: CombatEvent,
  content: Content,
  tick: number,
  out: AppEvent[],
): GameState {
  switch (e.type) {
    case 'xpGranted':
      return grantXp(state, e.skill, e.amount, out);
    case 'hitLanded':
    case 'missed':
      return addCombatChat(state, swingLine(state, e));
    case 'targetDied':
      return addChat(state, `You defeated the ${monsterName(state, e.target)}.`);
    case 'lootDropped':
      return applyLoot(state, e, content, tick, out);
    case 'needsApproach':
      return approach(state, content, e.position);
    case 'playerDied':
      return addImportantChat(clearPrayers(state, out), 'Oh dear, you are dead!');
    case 'playerRespawned': {
      const s = clearPrayers(cancelActions(state), out);
      return {
        ...disengageAll(s, out),
        movement: { ...clearPath(s.movement), position: { ...e.position }, destination: undefined },
        pendingGround: null,
      };
    }
    default:
      return state;
  }
}

/** Death ends every fight: engaged or chasing monsters give up and head home (monsterDisengaged). */
function disengageAll(state: GameState, out: AppEvent[]): GameState {
  const instances = { ...state.monsters.instances };
  for (const inst of Object.values(instances)) {
    if (inst.mode !== 'combat' && inst.mode !== 'aggro' && inst.mode !== 'flee') continue;
    instances[inst.id] = { ...inst, mode: 'returning', dest: null, fleeUntil: null };
    out.push({ type: 'monsterDisengaged', id: inst.id, reason: 'leash' });
  }
  return {
    ...state,
    combat: { ...state.combat, target: null, engaged: {} },
    monsters: { ...state.monsters, instances },
  };
}

/** Walk to a tile beside the target; re-path only when the current path no longer ends beside it. */
export function approach(state: GameState, content: Content, target: Tile): GameState {
  const path = state.movement.path;
  const end = path[path.length - 1];
  if (end && isAdjacentTo(end, target)) return state;
  const found = findPathToAdjacent(content.grid, state.movement.position, target, {
    occupied: occupancyFor(state, content),
  });
  if (found === null)
    return addImportantChat(
      { ...state, combat: { ...state.combat, target: null } },
      "I can't reach that.",
    );
  return { ...state, movement: setPath(state.movement, found) };
}

type Loot = Extract<CombatEvent, { type: 'lootDropped' }>;

/** Items go to the ground where it died; coins go straight to the wallet. */
function applyLoot(
  state: GameState,
  e: Loot,
  content: Content,
  tick: number,
  out: AppEvent[],
): GameState {
  let s = state;
  const names: string[] = [];
  for (const d of e.drops) {
    if ('coins' in d) {
      const w = add(s.wallet, d.coins);
      s = { ...s, wallet: w.state };
      out.push(...w.events);
      if (d.coins > 0) names.push(`${d.coins} coins`);
    } else {
      const def = content.items.get(d.itemId);
      if (!def) continue;
      const g = dropGroundItem(
        s.ground,
        { itemId: d.itemId, qty: d.quantity, x: e.position.x, y: e.position.y, tick },
        content.items,
      );
      s = { ...s, ground: g.state };
      out.push(...g.events);
      names.push(def.name.toLowerCase());
    }
  }
  return names.length ? addChat(s, `Loot: ${names.join(', ')}.`) : s;
}
