/** The player figure in 3D: look from prefs, anim state from game state, hit/death from hp events, HP bar, motion pref. */
import type { World3d } from '@render/three';
import { ONE_SHOT_HOLD_MS } from './oneShot3d';
import type { AnimState3d, MotionLevel3d } from '@render/three';
import { PLAYER_LOOKS } from '@render/index';
import { lookIdFromPrefs } from '@app/scenes/playerLook';
import { playerAnimFor } from '@app/game/playerAnim';
import type { SceneDeps } from '@app/scenes/WorldScene';

export const PLAYER_FIGURE = 'player';

type Player3dWorld = Pick<
  World3d,
  'addFigure' | 'removeFigure' | 'setEquipment' | 'setAnim' | 'setHealth' | 'setMotionLevel'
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
  frame(moving: boolean): void;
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
    });
  };
  const add = (): void => {
    world.addFigure(PLAYER_FIGURE, PLAYER_LOOKS[lookId]);
    sendGear();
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
  const unsub = deps.store.subscribe(() => {
    syncPrefs();
    syncGear();
  });

  let lastHp: number | null = null;
  const offEvents = deps.onEvents((events) => {
    for (const e of events) {
      if ((e.type === 'hitLanded' || e.type === 'missed') && e.attacker.kind === 'player') {
        if (!dead) {
          world.setAnim(PLAYER_FIGURE, 'attack');
          holdUntil = now() + ONE_SHOT_HOLD_MS.attack!;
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
          holdUntil = now() + ONE_SHOT_HOLD_MS.hit!;
          current = null;
        }
      }
      lastHp = hp.current;
    }
  });

  return {
    frame(moving) {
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
      if (base === current) return;
      current = base;
      world.setAnim(PLAYER_FIGURE, base);
    },
    destroy() {
      unsub();
      offEvents();
      world.removeFigure(PLAYER_FIGURE);
    },
  };
}
