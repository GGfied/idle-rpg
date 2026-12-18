import { describe, expect, it } from 'vitest';
import { walkPlayback } from '@render/three';
import {
  createMover,
  isMoving,
  MOVE_TAU,
  shortestAngle,
  stepMover,
  STOP_SPEED,
  TURN_RATE,
  turnToward,
  yawToward,
} from './motion3d';

const DT = 1 / 60;
/** Linear tick target: 1 tile per 0.6 s along +x, from t=0 until `stopAt` seconds. */
const lineTarget = (t: number, stopAt: number): { x: number; y: number } => ({
  x: Math.min(t, stopAt) / 0.6,
  y: 0,
});

function run(stopAt: number, total: number): number[] {
  const m = createMover({ x: 0, y: 0 });
  const speeds: number[] = [];
  for (let t = DT; t <= total; t += DT) speeds.push(m.update(lineTarget(t, stopAt), 0, DT).speed);
  return speeds;
}

describe('motion3d easing', () => {
  it('ramps up from rest, holds constant speed, then ramps down to a stop', () => {
    const v = run(3, 5);
    const full = 1 / 0.6;
    expect(v[0]).toBeLessThan(full * 0.3);
    expect(v[Math.round(0.15 / DT)]).toBeGreaterThan(full * 0.5);
    expect(v[Math.round(0.15 / DT)]).toBeLessThan(full);
    const mid = v.slice(Math.round(1 / DT), Math.round(2.5 / DT));
    expect(Math.max(...mid) - Math.min(...mid)).toBeLessThan(0.01);
    expect(mid[0]).toBeCloseTo(full, 1);
    expect(v[Math.round(3.05 / DT)]).toBeLessThan(full * 0.8);
    expect(v[v.length - 1]).toBe(0);
  });

  it('stays within a tick of the target and ends exactly on it', () => {
    const m = createMover({ x: 0, y: 0 });
    let worst = 0;
    for (let t = DT; t <= 3; t += DT) {
      const target = lineTarget(t, 2);
      const s = m.update(target, 0, DT);
      worst = Math.max(worst, target.x - s.x);
    }
    expect(worst).toBeLessThan(1);
    expect(worst).toBeCloseTo((1 / 0.6) * MOVE_TAU, 1);
    expect(m.state().x).toBeCloseTo(2 / 0.6, 3);
  });

  it('rounds a corner instead of snapping to it', () => {
    const m = createMover({ x: 0, y: 0 });
    for (let i = 0; i < 60; i++) m.update({ x: i * 0.0167, y: 0 }, 0, DT);
    const s = m.update({ x: 1, y: 0 }, 0, DT);
    const after = m.update({ x: 1, y: 0.05 }, 0, DT);
    expect(after.y).toBeGreaterThan(0);
    expect(after.y).toBeLessThan(0.05);
    expect(s.speed).toBeGreaterThan(0);
  });

  it('snaps on a teleport and ignores zero or huge frame times', () => {
    const m = createMover({ x: 0, y: 0 });
    expect(m.update({ x: 20, y: 0 }, 0, DT)).toMatchObject({ x: 20, speed: 0 });
    const still = stepMover(m.state(), { x: 20.5, y: 0 }, 0, 0);
    expect(still.x).toBe(20);
    expect(stepMover(m.state(), { x: 21, y: 0 }, 0, 50).x).toBeLessThan(21);
  });

  it('counts as stopped only once speed has decayed below the threshold', () => {
    const m = createMover({ x: 0, y: 0 });
    m.update({ x: 1, y: 0 }, 0, DT);
    expect(isMoving(m.state())).toBe(true);
    for (let i = 0; i < 120; i++) m.update({ x: 1, y: 0 }, 0, DT);
    expect(isMoving(m.state())).toBe(false);
    expect(m.state().speed).toBeLessThan(STOP_SPEED);
  });
});

describe('motion3d turning', () => {
  it('takes the shortest way round', () => {
    expect(shortestAngle(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(shortestAngle(0, -Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1);
  });

  it('is rate limited to TURN_RATE', () => {
    const s = stepMover({ x: 0, y: 0, speed: 0, yaw: 0 }, { x: 0, y: 0 }, Math.PI, DT);
    expect(s.yaw).toBeCloseTo(TURN_RATE * DT);
    let yaw = 0;
    let frames = 0;
    while (Math.abs(shortestAngle(yaw, Math.PI / 2)) > 1e-9) {
      yaw = turnToward(yaw, Math.PI / 2, TURN_RATE * DT);
      frames++;
    }
    expect(frames).toBe(Math.ceil(Math.PI / 2 / (TURN_RATE * DT)));
  });
});

describe('motion3d playback', () => {
  it('scales the gait with the smoothed speed and is slower while decelerating', () => {
    const v = run(3, 4);
    const full = walkPlayback(v[Math.round(2 / DT)]!);
    const slowing = walkPlayback(v[Math.round(3.1 / DT)]!);
    expect(slowing).toBeLessThan(full);
    expect(walkPlayback(2)).toBeGreaterThan(walkPlayback(1));
  });
});

describe('motion3d combat facing', () => {
  it('a stationary player ends up facing a target 2 tiles away, then returns when cleared', () => {
    const m = createMover({ x: 5, y: 5 }, 0);
    const toFoe = yawToward(m.state(), { x: 3, y: 5 }); // foe to the west
    for (let i = 0; i < 60; i++) m.update({ x: 5, y: 5 }, toFoe ?? 0, DT);
    expect(m.state().yaw).toBeCloseTo(-Math.PI / 2, 5);
    for (let i = 0; i < 60; i++) m.update({ x: 5, y: 5 }, 0, DT);
    expect(m.state().yaw).toBeCloseTo(0, 5);
  });

  it('yawToward is null on the same point and follows atan2(dx, dy)', () => {
    expect(yawToward({ x: 1, y: 1 }, { x: 1, y: 1 })).toBeNull();
    expect(yawToward({ x: 0, y: 0 }, { x: 0, y: 2 })).toBe(0);
    expect(yawToward({ x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(Math.PI / 2);
  });
});
