import { ANKLE_Y, arm, kf, leg, type Pose, type PoseFn } from './humanAnim3d';

/** Locomotion + idle poses. Cycle = two steps; dist = ground covered per cycle, dur = seconds at playback speed 1. */
export interface Gait {
  dur: number;
  dist: number;
  /** Fraction of the cycle each foot is on the ground. */
  stance: number;
  hipMid: number;
  bob: number;
  lift: number;
  armSwing: number;
  elbow: number;
  lean: number;
  yaw: number;
  /** Time (cycle fraction) at which the hips are highest, drives the vertical bob. */
  peak: number;
}
export const WALK: Gait = {
  dur: 1,
  dist: 1.2,
  stance: 0.6,
  hipMid: 0.885,
  bob: 0.02,
  lift: 0.1,
  armSwing: 0.45,
  elbow: 0.25,
  lean: 0.04,
  yaw: 0.12,
  peak: 0.25,
};
export const RUN: Gait = {
  dur: 0.7,
  dist: 2.4,
  stance: 0.3,
  hipMid: 0.8,
  bob: 0.05,
  lift: 0.26,
  armSwing: 0.8,
  elbow: 1.35,
  lean: 0.22,
  yaw: 0.16,
  peak: 0.4,
};

/** Playback speed so a gait moves at `groundSpeed` world units per second without foot sliding. */
export const gaitSpeed = (g: Gait, groundSpeed: number): number => (groundSpeed * g.dur) / g.dist;

const hermite = (a: number, b: number, m: number, s: number): number => {
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * m + (-2 * s3 + 3 * s2) * b + (s3 - s2) * m;
};

/** Ankle target (z in the hips frame at the cycle start, y, pitch) of the foot at cycle phase ph. */
export function footAt(
  g: Gait,
  ph: number,
): { z: number; y: number; pitch: number; stance: boolean } {
  const a = (g.dist * g.stance) / 2;
  if (ph < g.stance) {
    const x = ph / g.stance;
    const heel = kf(x, [
      [0, -0.32],
      [0.14, 0],
      [0.7, 0],
      [1, 0.55],
    ]);
    const rise =
      kf(x, [
        [0, 0],
        [0.7, 0],
        [1, 1],
      ]) * 0.05;
    return {
      z: a - 2 * a * x,
      y: ANKLE_Y + rise + Math.max(0, -heel) * 0.06,
      pitch: heel,
      stance: true,
    };
  }
  const s = (ph - g.stance) / (1 - g.stance);
  const m = -0.4 * g.dist * (1 - g.stance);
  return {
    z: hermite(-a, a, m, s),
    y: ANKLE_Y + 0.05 * (1 - s) * (1 - s) + g.lift * Math.sin(Math.PI * Math.pow(s, 0.85)),
    pitch: kf(s, [
      [0, 0.55],
      [0.4, 0.15],
      [1, -0.32],
    ]),
    stance: false,
  };
}

export function gaitPose(g: Gait): PoseFn {
  const TAU = Math.PI * 2;
  return (u: number, p: Pose) => {
    const c = Math.cos(TAU * u);
    const sn = Math.sin(TAU * u);
    p.hips = [
      -0.022 * sn * (g.dist < 2 ? 1 : 0.4),
      g.hipMid + g.bob * Math.cos(2 * TAU * (u - g.peak)),
      0,
    ];
    p.rot.hips = [0.02, g.yaw * c, -0.04 * sn];
    p.rot.spine = [g.lean * 0.6, -g.yaw * 0.55 * c, 0.025 * sn];
    p.rot.chest = [g.lean * 0.4, -g.yaw * 0.5 * c, 0.0];
    p.rot.neck = [-g.lean * 0.5, g.yaw * 0.3 * c, 0];
    p.rot.head = [-g.lean * 0.4, g.yaw * 0.3 * c, 0];
    for (const s of ['L', 'R'] as const) {
      const sg = s === 'L' ? 1 : -1;
      const ph = (u + (s === 'R' ? 0.5 : 0)) % 1;
      const f = footAt(g, ph);
      leg(p, s, f.z, f.y, f.pitch);
      // Opposite arm swings with this leg: rotation.x > 0 is backward, so the left arm is back at cycle start.
      const swing = sg * c * g.armSwing;
      arm(p, s, -swing, 0.05, g.elbow + 0.5 * Math.max(0, swing * -1));
    }
  };
}

/** Standing: breathing, slow weight shift, now and then a look to the side. */
export function idlePose(u: number, p: Pose): void {
  const TAU = Math.PI * 2;
  const breath = Math.sin(TAU * u * 2);
  const shift = Math.sin(TAU * u);
  p.hips = [0.014 * shift, 0.94 - 0.006 * Math.abs(shift), 0];
  p.rot.hips = [0, 0.03 * shift, 0.025 * shift];
  p.rot.spine = [0.01 * breath, -0.02 * shift, -0.02 * shift];
  p.rot.chest = [0.025 * breath, 0, 0];
  p.rot.shoulderL = [0, 0, 0.02 * breath];
  p.rot.shoulderR = [0, 0, -0.02 * breath];
  const look = kf(u, [
    [0, 0],
    [0.5, 0],
    [0.58, 0.45],
    [0.72, 0.45],
    [0.82, -0.2],
    [0.92, 0],
    [1, 0],
  ]);
  p.rot.neck = [0, look * 0.4, 0];
  p.rot.head = [0.01 * breath, look * 0.6, 0];
  const l = 0.5 + 0.5 * shift;
  leg(p, 'L', 0, ANKLE_Y, 0);
  leg(p, 'R', 0, ANKLE_Y, 0);
  // Relaxed leg bends a touch on the unloaded side.
  p.add('lowerLegL', 0.04 * (1 - l));
  p.add('lowerLegR', 0.04 * l);
  arm(p, 'L', 0.03 + 0.02 * breath, 0.07, 0.12);
  arm(p, 'R', 0.03 + 0.02 * breath, 0.07, 0.12);
}
