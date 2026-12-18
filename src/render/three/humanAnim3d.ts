import * as THREE from 'three';
import { BONE_DEFS, BONE_NAMES } from './humanSkeleton3d';

/**
 * Procedural clip toolkit for the realistic rig. A Pose is a rotation per bone plus the hips position; clips are
 * sampled from pose functions (u in 0..1) into THREE.AnimationClips (quaternion tracks for all 19 bones + hips
 * position, so a cross-fade never leaves a bone un-driven). Sign conventions: positive rotation.x tilts a limb that
 * hangs down BACKWARD and an upright spine FORWARD; arm "lift" is forward = negative x.
 */
export type Vec3 = [number, number, number];
export const REST_HIPS_Y = BONE_DEFS.find((b) => b.name === 'hips')!.at[1];
const HIP_JOINT_DY = 0.93 - REST_HIPS_Y;
const L1 = 0.44;
const L2 = 0.41;
export const ANKLE_Y = 0.08;

export class Pose {
  rot: Record<string, Vec3> = Object.fromEntries(BONE_NAMES.map((n) => [n, [0, 0, 0] as Vec3]));
  hips: Vec3 = [0, REST_HIPS_Y, 0];
  set(bone: string, x: number, y = 0, z = 0): this {
    this.rot[bone] = [x, y, z];
    return this;
  }
  add(bone: string, x: number, y = 0, z = 0): this {
    const r = this.rot[bone]!;
    r[0] += x;
    r[1] += y;
    r[2] += z;
    return this;
  }
}
export type PoseFn = (u: number, p: Pose) => void;

const sstep = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** Smooth keyframe curve: eases between [u, value] keys (zero velocity at keys, so holds read as pauses). */
export function kf(u: number, keys: [number, number][]): number {
  if (u <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [u1, v1] = keys[i]!;
    const [u0, v0] = keys[i - 1]!;
    if (u <= u1) return v0 + (v1 - v0) * sstep((u - u0) / (u1 - u0));
  }
  return keys[keys.length - 1]![1];
}

/** Arm: forward lift, outward abduction, elbow flexion (all >= 0 = the natural direction), wrist pitch, twist. */
export function arm(
  p: Pose,
  s: 'L' | 'R',
  lift: number,
  abd: number,
  elbow: number,
  wrist = 0,
  twist = 0,
): void {
  p.set(`upperArm${s}`, -lift, twist, (s === 'R' ? 1 : -1) * abd);
  p.set(`lowerArm${s}`, -elbow);
  p.set(`hand${s}`, wrist);
}

/**
 * Two-bone leg IK in the sagittal plane. ankleU = ankle forward of the origin (world z), ankleY = ankle height,
 * pitch = foot pitch vs the ground (+ = toes down). Sets thigh, shin and foot rotations (hips assumed upright).
 */
export function leg(p: Pose, s: 'L' | 'R', ankleU: number, ankleY: number, pitch: number): void {
  const dx = ankleU - p.hips[2];
  const dy = ankleY - (p.hips[1] + HIP_JOINT_DY);
  const D = Math.min((L1 + L2) * 0.998, Math.max(0.2, Math.hypot(dx, dy)));
  const ad = Math.atan2(dx, -dy);
  const beta = Math.acos(Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)));
  const gamma = Math.acos(Math.min(1, (L2 * L2 + D * D - L1 * L1) / (2 * L2 * D)));
  const aT = ad + beta;
  const aS = ad - gamma;
  p.set(`upperLeg${s}`, -aT);
  p.set(`lowerLeg${s}`, aT - aS);
  p.set(`foot${s}`, pitch + aS);
}

const eul = new THREE.Euler(0, 0, 0, 'YXZ');
const q = new THREE.Quaternion();

/** Sample fn into a clip. `loop` clips end on their first frame. amp scales rotations + hips offset from rest. */
export function makeClip(
  name: string,
  dur: number,
  frames: number,
  loop: boolean,
  amp: number,
  fn: PoseFn,
): THREE.AnimationClip {
  const n = loop ? frames : frames + 1;
  const times: number[] = [];
  const rots: Record<string, number[]> = Object.fromEntries(BONE_NAMES.map((b) => [b, []]));
  const hipsPos: number[] = [];
  const p = new Pose();
  for (let i = 0; i < n; i++) {
    const u = i / frames;
    times.push(u * dur);
    p.rot = Object.fromEntries(BONE_NAMES.map((b) => [b, [0, 0, 0] as Vec3]));
    p.hips = [0, REST_HIPS_Y, 0];
    fn(u, p);
    for (const b of BONE_NAMES) {
      const r = p.rot[b]!;
      q.setFromEuler(eul.set(r[0] * amp, r[1] * amp, r[2] * amp));
      rots[b]!.push(q.x, q.y, q.z, q.w);
    }
    hipsPos.push(p.hips[0] * amp, REST_HIPS_Y + (p.hips[1] - REST_HIPS_Y) * amp, p.hips[2] * amp);
  }
  if (loop) {
    times.push(dur);
    for (const b of BONE_NAMES) rots[b]!.push(...rots[b]!.slice(0, 4));
    hipsPos.push(hipsPos[0]!, hipsPos[1]!, hipsPos[2]!);
  }
  const tracks: THREE.KeyframeTrack[] = BONE_NAMES.map(
    (b) => new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, rots[b]!),
  );
  tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, hipsPos));
  return new THREE.AnimationClip(name, dur, tracks);
}
