/** The player figure in 3D: look from prefs, anim state from game state, hit/death from hp events, HP bar, motion pref. */
import type { World3d } from '@render/three';
import { holdsFor } from './oneShot3d';
import { walkPlayback, runPlayback } from '@render/three';
import type { AnimState3d, MotionLevel3d } from '@render/three';
import { lookIdFromPrefs } from '@app/scenes/playerLook';
import { playerAnimFor } from '@app/game/playerAnim';
import type { SceneDeps } from '@app/scenes/WorldScene';

export const PLAYER_FIGURE = 'player';
const HOLDS = holdsFor(true);
/** Seconds per game tick (600 ms); a tile is 1 world unit. */
const TICK_S = 0.6;

type Player3dWorld = Pick<
  World3d,
  | 'addFigure'
  | 'removeFigure'
  | 'setEquipment'
  | 'setAnim'
  | 'setHealth'
  | 'setMotionLevel'
  | 'setPrayers'
>;

/** Tool kind (gather, fishing method, lighting/cooking) -> the 3D work pose. */
const WORK_POSE: Readonly<Record<string, AnimState3d>> = {
  axe: 'chop',
  pickaxe: 'mine',
  net: 'fish',
  rod: 'fish',
  lighting: 'cook',
  cooking: 'cook',
};

export interface Player3d {
  /** Per frame: pick walk/run/work/idle from state (`moving` = the render trail is mid-step). */
  frame(moving: boolean, tilesPerTick?: number): void;
  destroy(): void;
}

export function createPlayer3d(
  world: Player3dWorld,
  deps: SceneDeps,
  now: () => number = () => performance.now(),
): Player3d {
  let prefs = deps.store.getState().prefs;
  let lookId = lookIdFromPrefs(prefs);
  let motion: MotionLevel3d | undefined;
  let current: AnimState3d | null = null;
  let currentSpeed = 1;
  let holdUntil = 0;
  let dead = false;

  let worn = deps.store.getState().game.equipment;
  const sendGear = (): void => {
    const e = worn;
    world.setEquipment(PLAYER_FIGURE, {
      weapon: e.weapon,
      shield: e.shield,
      head: e.head,
      body: e.body,
      legs: e.legs,
      hands: e.hands,
      feet: e.feet,
      neck: e.neck,
      cape: e.cape,
      ring: e.ring,
      ammo: e.ammo,
    });
  };
  let shownPrayers: readonly string[] = [];
  const sendPrayers = (): void => {
    if (shownPrayers.length > 0) world.setPrayers(PLAYER_FIGURE, shownPrayers);
  };
  const syncPrayers = (): void => {
    const ids = deps.store.getState().game.activePrayers.active;
    if (ids === shownPrayers) return;
    shownPrayers = ids;
    world.setPrayers(PLAYER_FIGURE, ids);
  };
  const add = (): void => {
    world.addFigure(PLAYER_FIGURE, lookId);
    sendGear();
    sendPrayers();
    current = null;
  };
  const syncGear = (): void => {
    const e = deps.store.getState().game.equipment;
    if (e === worn) return;
    worn = e;
    sendGear();
  };
  const syncPrefs = (): void => {
    const p = deps.store.getState().prefs;
    if (p === prefs && motion !== undefined) return;
    prefs = p;
    if (p.visuals.animations !== motion) {
      motion = p.visuals.animations;
      world.setMotionLevel(motion);
    }
    const next = lookIdFromPrefs(p);
    if (next !== lookId) {
      lookId = next;
      world.removeFigure(PLAYER_FIGURE);
      add();
    }
  };
  add();
  syncPrefs();
  syncPrayers();
  const unsub = deps.store.subscribe(() => {
    syncPrefs();
    syncGear();
    syncPrayers();
  });

  let lastHp: number | null = null;
  const offEvents = deps.onEvents((events) => {
    for (const e of events) {
      if ((e.type === 'hitLanded' || e.type === 'missed') && e.attacker.kind === 'player') {
        if (!dead) {
          syncGear();
          world.setAnim(PLAYER_FIGURE, 'attack');
          holdUntil = now() + HOLDS.attack!;
          current = null;
        }
        continue;
      }
      if (e.type !== 'hpChanged') continue;
      const hp = e as { current: number; max: number };
      world.setHealth(PLAYER_FIGURE, hp.current < hp.max ? hp.current / hp.max : null);
      if (hp.current <= 0) {
        dead = true;
        world.setAnim(PLAYER_FIGURE, 'death');
      } else {
        if (dead) current = null;
        dead = false;
        if (lastHp !== null && hp.current < lastHp) {
          world.setAnim(PLAYER_FIGURE, 'hit');
          holdUntil = now() + HOLDS.hit!;
          current = null;
        }
      }
      lastHp = hp.current;
    }
  });

  return {
    frame(moving, tilesPerTick = 1) {
      if (dead || now() < holdUntil) return;
      const g = deps.store.getState().game;
      const input = playerAnimFor(g, moving);
      const base: AnimState3d = moving
        ? g.movement.running
          ? 'run'
          : 'walk'
        : input.gathering
          ? (WORK_POSE[input.toolKind ?? ''] ?? 'idle')
          : 'idle';
      const gait = base === 'walk' || base === 'run';
      const speed = !gait
        ? 1
        : (base === 'run' ? runPlayback : walkPlayback)(Math.max(tilesPerTick, 0.01) / TICK_S);
      if (base === current && (!gait || Math.abs(speed - currentSpeed) < 0.05)) return;
      current = base;
      currentSpeed = speed;
      if (gait) world.setAnim(PLAYER_FIGURE, base, speed);
      else world.setAnim(PLAYER_FIGURE, base);
    },
    destroy() {
      unsub();
      offEvents();
      world.removeFigure(PLAYER_FIGURE);
    },
  };
}
