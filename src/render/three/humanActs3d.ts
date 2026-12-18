import { ANKLE_Y, arm, kf, leg, type Pose, type PoseFn } from './humanAnim3d';

/** Work, combat and death poses for the realistic rig (u = 0..1 over the clip). */
const TAU = Math.PI * 2;

/** Both feet planted: `front` foot forward by `step`, hips shifted by hz (world z), hips height hy. */
function stance(p: Pose, hz: number, hy: number, step: number, front: 'L' | 'R'): void {
  p.hips = [0, hy, hz];
  leg(p, front, step, ANKLE_Y, 0);
  leg(p, front === 'L' ? 'R' : 'L', -0.12, ANKLE_Y, 0.05);
}

/** Two-handed overhead swing with a hold at the top and an impact pause. */
export function swingPose(heavy: boolean): PoseFn {
  return (u, p) => {
    const raise = kf(u, [
      [0, 0.3],
      [0.38, 1],
      [0.48, 1],
      [0.58, 0],
      [0.8, 0],
      [1, 0.3],
    ]);
    const lean = kf(u, [
      [0, 0.06],
      [0.38, -0.22],
      [0.48, -0.22],
      [0.58, 0.5],
      [0.8, 0.5],
      [1, 0.06],
    ]);
    const lift = 0.9 + raise * 1.9 - (1 - raise) * 0.1;
    const elbow = 0.55 + raise * 0.5 - (heavy ? 0 : 0.05);
    const wrist = kf(u, [
      [0, 0.7],
      [0.38, 1.3],
      [0.48, 1.3],
      [0.58, 1.1],
      [0.8, 1.1],
      [1, 0.7],
    ]);
    const hz = kf(u, [
      [0, 0],
      [0.4, -0.05],
      [0.58, 0.14],
      [0.8, 0.14],
      [1, 0],
    ]);
    stance(p, hz, 0.93 - (1 - raise) * 0.06, 0.2, 'L');
    p.rot.hips = [
      0,
      kf(u, [
        [0, 0],
        [0.4, 0.18],
        [0.58, -0.2],
        [0.8, -0.2],
        [1, 0],
      ]),
      0,
    ];
    p.rot.spine = [lean * 0.6, 0, 0];
    p.rot.chest = [lean * 0.4, 0, 0];
    p.rot.neck = [-lean * 0.4, 0, 0];
    p.rot.head = [-lean * 0.3 + 0.1, 0, 0];
    const abd = -0.32;
    arm(p, 'R', lift, abd, elbow, wrist);
    arm(p, 'L', lift - 0.15, abd + 0.1, elbow + 0.1, wrist - 0.2);
  };
}

export function fishPose(u: number, p: Pose): void {
  const cast = kf(u, [
    [0, 0],
    [0.1, 1],
    [0.18, 1],
    [0.26, -0.5],
    [0.34, 0],
    [1, 0],
  ]);
  const bob =
    Math.sin(TAU * u * 6) *
    0.04 *
    kf(u, [
      [0, 0],
      [0.35, 1],
      [1, 1],
    ]);
  const hold = 1.0 + bob - cast * 0.4;
  stance(p, 0, 0.93, 0.1, 'L');
  p.rot.spine = [0.06 - cast * 0.12, 0.1, 0];
  p.rot.head = [0.12, -0.1, 0];
  arm(p, 'R', hold + cast * 0.9, 0.12, 1.0 - cast * 0.5, 0.2);
  arm(p, 'L', hold - 0.15 + cast * 0.8, 0.2, 1.25 - cast * 0.5, 0.1);
}

export function cookPose(u: number, p: Pose): void {
  const c = Math.cos(TAU * u * 2);
  const s = Math.sin(TAU * u * 2);
  stance(p, 0.02, 0.92, 0.04, 'L');
  p.rot.spine = [0.22, 0, 0];
  p.rot.chest = [0.1, Math.sin(TAU * u * 2) * 0.05, 0];
  p.rot.head = [0.15, 0, 0];
  arm(p, 'R', 0.95 + 0.12 * s, 0.22 + 0.1 * c, 1.15, 0.25);
  arm(p, 'L', 0.85, 0.3, 1.25, 0.1);
}

/** Armed attack: wind-up (0-0.3), strike (0.3-0.5), recover. Unarmed: a jab with the rear hand. */
export function attackPose(armed: boolean): PoseFn {
  return (u, p) => {
    const w = kf(u, [
      [0, 0],
      [0.3, 1],
      [0.5, 0],
      [1, 0],
    ]);
    const k = kf(u, [
      [0, 0],
      [0.3, 0],
      [0.5, 1],
      [0.66, 1],
      [1, 0],
    ]);
    const hz = -0.1 * w + 0.22 * k;
    const yaw = 0.42 * w - 0.5 * k;
    stance(p, hz, 0.93 - 0.04 * k - 0.02 * w, 0.18 + 0.12 * k, 'L');
    p.rot.hips = [0, yaw * 0.7, 0];
    p.rot.spine = [-0.1 * w + 0.28 * k, yaw * 0.5, 0];
    p.rot.chest = [0, yaw * 0.3, 0];
    p.rot.head = [0.05, -yaw * 0.6, 0];
    if (armed) {
      arm(
        p,
        'R',
        0.95 + 1.1 * w - 1.5 * k,
        0.25 + 0.2 * w - 0.25 * k,
        1.1 * w + 0.3 + 0.3 * (1 - k) * 0,
        0.9 * w + 0.4 * k,
      );
      arm(p, 'L', 0.9 + 0.15 * k, 0.45, 1.5, 0.1);
    } else {
      arm(p, 'R', 0.7 + 0.5 * w + 1.15 * k - 1.15 * w * 0, 0.15, 1.8 * (1 - k * 0.85) + 0.2 * w, 0);
      arm(p, 'L', 0.85, 0.2, 1.7, 0);
    }
  };
}

export function hitPose(u: number, p: Pose): void {
  const f = kf(u, [
    [0, 0],
    [0.22, 1],
    [0.55, 0.6],
    [1, 0],
  ]);
  stance(p, -0.1 * f, 0.93 - 0.04 * f, 0.1, 'L');
  p.rot.hips = [0, 0.1 * f, 0];
  p.rot.spine = [-0.3 * f, -0.12 * f, 0.06 * f];
  p.rot.chest = [-0.15 * f, 0, 0];
  p.rot.neck = [-0.2 * f, 0, 0];
  p.rot.head = [-0.18 * f, 0.15 * f, 0];
  arm(p, 'L', 0.35 * f + 0.03, 0.5 * f + 0.07, 0.4 * f + 0.12);
  arm(p, 'R', 0.4 * f + 0.03, 0.55 * f + 0.07, 0.4 * f + 0.12);
}

/** Knees buckle, the body drops, topples onto its back with a small rebound, settles. */
export function deathPose(u: number, p: Pose): void {
  const buckle = kf(u, [
    [0, 0],
    [0.28, 1],
    [1, 1],
  ]);
  const fall = kf(u, [
    [0.2, 0],
    [0.62, 1],
    [0.72, 0.93],
    [0.82, 1],
    [1, 1],
  ]);
  const hy = 0.93 - 0.3 * buckle - 0.67 * fall;
  p.hips = [0, Math.max(hy, 0.17), -0.7 * fall];
  p.rot.hips = [-1.5 * fall + 0.15 * buckle * (1 - fall), 0, 0.08 * fall];
  p.rot.spine = [0.3 * buckle * (1 - fall), 0, 0];
  p.rot.head = [0.35 * buckle * (1 - fall) - 0.2 * fall, 0.3 * fall, 0];
  const kneel = 1.7 * buckle * (1 - fall) + 0.35 * fall;
  for (const s of ['L', 'R'] as const) {
    const o = s === 'L' ? 1 : -1;
    // Standing legs fold under the body, then relax (in the hips frame while lying down).
    p.rot[`upperLeg${s}`] = [-1.05 * buckle * (1 - fall) - 0.05 * fall, 0, -0.12 * fall * o];
    p.rot[`lowerLeg${s}`] = [kneel, 0, 0];
    p.rot[`foot${s}`] = [0.4 * buckle * (1 - fall), 0, 0];
    arm(p, s, 0.3 * buckle * (1 - fall) - 0.1 * fall, 0.25 * buckle + 0.7 * fall, 0.4 + 0.2 * fall);
  }
}
