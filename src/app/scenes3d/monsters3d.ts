/** Monster figures in 3D: spawn/move/die from a state selector, swings and splats from combat events. */
import type { World3d } from '@render/three';
import { createMover, frameClock, isMoving, yawToward } from './motion3d';
import type { Mover } from './motion3d';
import { ONE_SHOT_HOLD_MS } from './oneShot3d';
import type { AnimState3d } from '@render/three';
import { advanceTrail, renderPosition, startTrail } from '@app/scenes/renderTrail';
import type { Trail } from '@app/scenes/renderTrail';
import type { GameState } from '@app/game/types';
import type { MonsterSnap } from '@app/game/monsterSnaps';

export type { MonsterSnap };
import type { MenuOption } from '@app/store';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { nameplatesOn, vfxOn } from './feedback3d';
import { PLAYER_FIGURE } from './player3d';

export const MONSTER_PREFIX = 'mon:';
export const DEATH_MS = 1500;
/** A ground tap this close (tiles) to a monster's drawn or logical position counts as tapping it. */
export const TAP_NEAR_TILES = 1.5;
export const SPLAT_HIT = '#ff4040';
export const SPLAT_MISS = '#4aa8ff';

export interface MonsterHooks {
  select(game: GameState): readonly MonsterSnap[];
  attack(id: string): void;
  menu(id: string): { title: string; options: MenuOption[] };
}

export const NO_MONSTERS: MonsterHooks = {
  select: () => [],
  attack: () => undefined,
  menu: () => ({ title: 'Monster', options: [] }),
};

type Monsters3dWorld = Pick<
  World3d,
  | 'addMonster'
  | 'moveMonster'
  | 'removeMonster'
  | 'setAnim'
  | 'setHealth'
  | 'floatText'
  | 'setLabel'
>;

export interface Monsters3d {
  /** Per frame: interpolate positions between ticks, finish one-shot anims, remove the dead. */
  frame(): void;
  tap(id: string): boolean;
  /** Fuzzy tap: attack the live monster standing on (or drawn within about a tile of) a tapped ground tile. */
  tapNear(tile: { x: number; y: number }): boolean;
  menu(id: string, x: number, y: number): boolean;
  destroy(): void;
}

interface Live {
  trail: Trail;
  mover: Mover;
  facing: number;
  /** Looping/state anim wanted now, and the one last sent to the renderer. */
  base: AnimState3d;
  applied: AnimState3d | null;
  holdUntil: number;
  diedAt: number | null;
  /** Removed after dying; added again when the instance is alive. */
  gone: boolean;
  snap: MonsterSnap;
  plate: string | null;
}

export function createMonsters3d(
  world: Monsters3dWorld,
  deps: SceneDeps,
  hooks: MonsterHooks = NO_MONSTERS,
  now: () => number = () => performance.now(),
): Monsters3d {
  const live = new Map<string, Live>();
  const dtSeconds = frameClock(now);
  const apply = (pid: string, l: Live): void => {
    if (l.gone || l.applied === l.base || now() < l.holdUntil) return;
    l.applied = l.base;
    world.setAnim(pid, l.base);
  };
  const oneShot = (pid: string, anim: AnimState3d): void => {
    const l = live.get(pid);
    if (!l || l.gone || l.diedAt !== null) return;
    world.setAnim(pid, anim);
    l.applied = null;
    l.holdUntil = now() + (ONE_SHOT_HOLD_MS[anim] ?? 400);
  };
  const plates = (pid: string, l: Live): void => {
    const on = nameplatesOn(deps.store.getState().prefs);
    const text = on && !l.gone && !l.snap.dead ? (l.snap.label ?? null) : null;
    if (text === l.plate) return;
    l.plate = text;
    world.setLabel(pid, text, { color: l.snap.labelColor ?? '#ffffff' });
  };
  const sync = (): void => {
    const st = deps.store.getState();
    const seen = new Set<string>();
    for (const m of hooks.select(st.game)) {
      const pid = MONSTER_PREFIX + m.id;
      seen.add(pid);
      let l = live.get(pid);
      if (!l || (l.gone && !m.dead)) {
        world.addMonster(pid, m.kind, m.x, m.y, m.size ?? 1);
        l = {
          trail: startTrail(m, deps.tick()),
          mover: createMover(m, l?.facing ?? 0),
          facing: l?.facing ?? 0,
          base: 'idle',
          applied: null,
          holdUntil: 0,
          diedAt: null,
          gone: false,
          snap: m,
          plate: null,
        };
        live.set(pid, l);
      }
      l.snap = m;
      if (l.gone) continue;
      const before = l.trail;
      l.trail = advanceTrail(before, m, deps.tick());
      const sx = l.trail.to.x - l.trail.from.x;
      const sy = l.trail.to.y - l.trail.from.y;
      if (l.trail !== before && (sx !== 0 || sy !== 0)) l.facing = Math.atan2(sx, sy);
      if (m.dead) {
        if (l.diedAt === null) {
          l.diedAt = now();
          l.base = 'death';
          l.applied = null;
          l.holdUntil = 0;
        }
      } else {
        l.diedAt = null;
        l.base = sx !== 0 || sy !== 0 || isMoving(l.mover.state()) ? 'walk' : 'idle';
      }
      apply(pid, l);
      world.setHealth(
        pid,
        !m.dead && (m.hp < m.maxHp || m.inCombat) ? Math.max(0, m.hp / m.maxHp) : null,
      );
      plates(pid, l);
    }
    for (const pid of [...live.keys()]) {
      if (seen.has(pid)) continue;
      if (!live.get(pid)!.gone) world.removeMonster(pid);
      live.delete(pid);
    }
  };
  sync();
  const unsub = deps.store.subscribe(sync);

  const offEvents = deps.onEvents((events) => {
    const splats = vfxOn(deps.store.getState().prefs);
    const splat = (id: string, damage: number | null): void => {
      if (!splats) return;
      if (damage !== null && damage > 0)
        world.floatText(id, String(damage), SPLAT_HIT, { splat: 'hit' });
      else world.floatText(id, '0', SPLAT_MISS, { splat: 'miss' });
    };
    for (const e of events) {
      if (e.type !== 'attackStarted' && e.type !== 'hitLanded' && e.type !== 'missed') continue;
      const swing = e.type !== 'attackStarted';
      if (e.attacker.kind === 'monster') oneShot(MONSTER_PREFIX + e.attacker.id, 'attack');
      if (e.defender.kind === 'monster') {
        const pid = MONSTER_PREFIX + e.defender.id;
        if (e.type === 'hitLanded') oneShot(pid, 'hit');
        if (swing && live.has(pid)) splat(pid, e.type === 'hitLanded' ? e.damage : null);
      } else if (e.type === 'missed' || (e.type === 'hitLanded' && e.damage === 0)) {
        // Player damage splats come from feedback3d (hp drop); a block or miss has no hp change.
        splat(PLAYER_FIGURE, null);
      }
    }
  });

  return {
    frame() {
      const a = deps.alpha();
      const t = now();
      const dt = dtSeconds();
      const me = deps.store.getState().game.movement.position;
      for (const [pid, l] of live) {
        if (l.gone) continue;
        if (l.diedAt !== null && t - l.diedAt >= DEATH_MS) {
          world.removeMonster(pid);
          l.gone = true;
          l.plate = null;
          continue;
        }
        // A monster in combat faces the player (its target); otherwise its last step direction.
        const toMe = l.snap.inCombat && !l.snap.dead ? yawToward(l.mover.state(), me) : null;
        const p = l.mover.update(renderPosition(l.trail, a), toMe ?? l.facing, dt);
        const stepping = l.trail.to.x !== l.trail.from.x || l.trail.to.y !== l.trail.from.y;
        if (!l.snap.dead) l.base = stepping || isMoving(p) ? 'walk' : 'idle';
        apply(pid, l);
        world.moveMonster(pid, p.x, p.y, p.yaw);
      }
    },
    tap(id) {
      if (!live.has(id)) return false;
      deps.store.getState().closeMenu();
      hooks.attack(id.slice(MONSTER_PREFIX.length));
      return true;
    },
    tapNear(tile) {
      let best: string | null = null;
      let bestD = TAP_NEAR_TILES;
      for (const [pid, l] of live) {
        if (l.gone || l.snap.dead) continue;
        const p = l.mover.state();
        const d = Math.min(
          Math.hypot(p.x - tile.x, p.y - tile.y),
          Math.hypot(l.snap.x - tile.x, l.snap.y - tile.y),
        );
        if (d < bestD) {
          bestD = d;
          best = pid;
        }
      }
      return best !== null && this.tap(best);
    },
    menu(id, x, y) {
      if (!live.has(id)) return false;
      const m = hooks.menu(id.slice(MONSTER_PREFIX.length));
      deps.store.getState().openMenu({
        x,
        y,
        title: m.title,
        options: [...m.options, { label: 'Cancel', onSelect: () => undefined }],
      });
      return true;
    },
    destroy() {
      unsub();
      offEvents();
      for (const [pid, l] of live) {
        if (!l.gone) {
          world.removeMonster(pid);
          world.setLabel(pid, null);
        }
      }
      live.clear();
    },
  };
}
