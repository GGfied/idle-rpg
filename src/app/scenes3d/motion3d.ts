/** Smoothed 3D movement shared by the player and monsters: eased start/stop, rounded corners, damped turning. */

/** Follow time constant (s): ~150 ms to reach full speed from rest and to settle on the last tile. */
export const MOVE_TAU = 0.08;
/** Max turn rate (rad/s). */
export const TURN_RATE = 10;
/** Below this ground speed (tiles/s) a figure counts as stopped (idle anim). */
export const STOP_SPEED = 0.2;
/** A target further than this (tiles) is a teleport: jump instead of gliding. */
export const SNAP_DISTANCE = 3;
/** Longest frame step (s) simulated, so a background tab does not fling figures about. */
export const MAX_DT = 0.1;

export interface Pt {
  x: number;
  y: number;
}

export interface MoverState extends Pt {
  /** Ground speed this frame, tiles per second. */
  speed: number;
  /** Facing in radians (atan2(dx, dy)). */
  yaw: number;
}

const TWO_PI = Math.PI * 2;

/** Signed shortest angular difference `to - from`, in (-PI, PI]. */
export function shortestAngle(from: number, to: number): number {
  let d = (to - from) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  else if (d <= -Math.PI) d += TWO_PI;
  return d;
}

/** Facing (radians, atan2(dx, dy)) from one point toward another; null when they coincide. */
export function yawToward(from: Pt, to: Pt): number | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return dx === 0 && dy === 0 ? null : Math.atan2(dx, dy);
}

/** Rotate `from` toward `to` by at most `maxStep` radians, the short way round. */
export function turnToward(from: number, to: number, maxStep: number): number {
  const d = shortestAngle(from, to);
  return Math.abs(d) <= maxStep ? from + d : from + Math.sign(d) * maxStep;
}

/**
 * Advance one frame: first-order follow of `target` (the linear tick trail), which ramps speed up from
 * rest, settles on the last tile, keeps the target's speed on a continuous path and rounds corners.
 * Facing turns toward `wantYaw` at TURN_RATE.
 */
export function stepMover(s: MoverState, target: Pt, wantYaw: number, dtRaw: number): MoverState {
  const dt = Math.min(Math.max(dtRaw, 0), MAX_DT);
  const yaw = turnToward(s.yaw, wantYaw, TURN_RATE * dt);
  if (Math.hypot(target.x - s.x, target.y - s.y) > SNAP_DISTANCE) {
    return { x: target.x, y: target.y, speed: 0, yaw };
  }
  if (dt === 0) return { ...s, yaw };
  const k = 1 - Math.exp(-dt / MOVE_TAU);
  let x = s.x + (target.x - s.x) * k;
  let y = s.y + (target.y - s.y) * k;
  if (Math.hypot(target.x - x, target.y - y) < 0.002) {
    x = target.x;
    y = target.y;
  }
  return { x, y, speed: Math.hypot(x - s.x, y - s.y) / dt, yaw };
}

export const isMoving = (s: MoverState): boolean => s.speed > STOP_SPEED;

/** A stateful mover for one figure. */
export interface Mover {
  state(): MoverState;
  update(target: Pt, wantYaw: number, dtSeconds: number): MoverState;
}

export function createMover(start: Pt, yaw = 0): Mover {
  let s: MoverState = { x: start.x, y: start.y, speed: 0, yaw };
  return {
    state: () => s,
    update(target, wantYaw, dt) {
      s = stepMover(s, target, wantYaw, dt);
      return s;
    },
  };
}

/** Per-frame delta (s) from a clock in ms; first call returns 0. */
export function frameClock(now: () => number): () => number {
  let last: number | null = null;
  return () => {
    const t = now();
    const dt = last === null ? 0 : (t - last) / 1000;
    last = t;
    return dt;
  };
}
