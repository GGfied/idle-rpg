import * as THREE from 'three';
import {
  Builder,
  REGIONS,
  blend,
  chain,
  radiusAt,
  single,
  smooth,
  smoothKeys,
  type AoFn,
  type Key,
  type Palette,
  type Region,
  type RegionFn,
  type WeightFn,
} from './humanMesh3d';
import { buildClothing } from './humanClothes3d';
import { boneIndex } from './humanSkeleton3d';

/**
 * Smooth body of the realistic figure style: ONE SkinnedMesh (torso, legs, arms, hands, boots) built from elliptical
 * tube sections with smooth skin weights, plus clothing layers (humanClothes3d) merged into the same geometry. Colours
 * are vertex colour regions (see humanMesh3d) times a baked ambient-occlusion factor, so forms read without textures.
 */
export { REGIONS, type Palette, type Region };

export const ARM_X = 0.205;
export const LEG_X = 0.09;

/** Bone chains by body part. Joint heights match humanSkeleton3d. */
export const TORSO = chain(
  ['hips', 'spine', 'chest', 'neck', 'head'],
  [1.05, 1.22, 1.485, 1.58],
  [0.08, 0.08, 0.03, 0.02],
);
export const legChain = (s: string): WeightFn =>
  chain([`upperLeg${s}`, `lowerLeg${s}`, `foot${s}`], [0.49, 0.085], [0.07, 0.03]);
export const armChain = (s: string): WeightFn =>
  chain(
    [`shoulder${s}`, `upperArm${s}`, `lowerArm${s}`, `hand${s}`],
    [1.46, 1.18, 0.925],
    [0.03, 0.05, 0.03],
  );

export const TORSO_KEYS: Key[] = [
  [0.76, 0, 0],
  [0.8, 0.12, 0.085],
  [0.88, 0.17, 0.108],
  [0.96, 0.174, 0.112],
  [1.04, 0.15, 0.098],
  [1.13, 0.158, 0.104],
  [1.24, 0.178, 0.116, 0, 0.008],
  [1.34, 0.19, 0.12, 0, 0.01],
  [1.41, 0.182, 0.106],
  [1.45, 0.15, 0.09],
  [1.48, 0.095, 0.072],
  [1.52, 0.054, 0.054],
  [1.6, 0.052, 0.052],
  [1.63, 0, 0],
];
export const legKeys = (x: number): Key[] => [
  [0.055, 0, 0],
  [0.065, 0.036, 0.038, x],
  [0.09, 0.038, 0.04, x],
  [0.2, 0.048, 0.052, x],
  [0.34, 0.066, 0.07, x, -0.01],
  [0.47, 0.056, 0.06, x],
  [0.56, 0.07, 0.074, x],
  [0.72, 0.09, 0.096, x],
  [0.86, 0.098, 0.1, x],
  [0.97, 0.094, 0.096, x],
  [1.01, 0, 0, x],
];
/** Arm with deltoid (1.38), biceps (1.3), tapering elbow (1.18) and forearm bulge (1.1) to a narrow wrist. */
export const armKeys = (x: number): Key[] => [
  [0.905, 0, 0, x * 1.06],
  [0.93, 0.029, 0.026, x * 1.06],
  [0.965, 0.033, 0.031, x * 1.05],
  [0.985, 0.036, 0.034, x * 1.045],
  [1.005, 0.038, 0.036, x * 1.04],
  [1.08, 0.046, 0.044, x * 1.03],
  [1.17, 0.038, 0.038, x * 1.01],
  [1.26, 0.047, 0.047, x],
  [1.35, 0.055, 0.055, x],
  [1.4, 0.06, 0.058, x],
  [1.44, 0.054, 0.052, x],
  [1.47, 0.032, 0.03, x],
  [1.485, 0, 0, x],
];
export const LEG_PROFILE = legKeys(0);

export interface BodyOptions {
  outfit: 'tunic' | 'coat';
  apron: boolean;
  shirt: boolean;
  vest?: boolean;
  scarf?: boolean;
}

/** Soft shadows in the armpits, crotch, under the chin, behind knees; lighter shoulder tops. */
const torsoAo: AoFn = (y, x, nx) => {
  let a = 1;
  if (y > 1.28 && y < 1.43 && Math.abs(x) > 0.15) a *= 0.8;
  if (y > 1.42) a *= 1.08;
  if (y < 0.86) a *= 0.8 + 0.2 * smooth(0.78, 0.86, y);
  if (y > 1.45 && y < 1.55) a *= 0.86;
  void nx;
  return a;
};
const legAo: AoFn = (y, x, nx) => {
  let a = 1;
  const inner = x * nx < 0 ? Math.min(1, -x * nx * 6) : 0;
  if (y > 0.74) a *= 1 - 0.28 * inner * smooth(0.74, 0.92, y);
  if (y > 0.44 && y < 0.54) a *= 0.92;
  return a;
};
const armAo: AoFn = (y, x, nx) => {
  let a = 1;
  const inner = x * nx < 0 ? Math.min(1, -x * nx * 6) : 0;
  if (y > 1.25) a *= 1 - 0.3 * inner * smooth(1.25, 1.37, y);
  if (y > 1.4) a *= 1.1;
  return a;
};

const torsoRegion =
  (o: BodyOptions): RegionFn =>
  (y, nz, dx) => {
    if (y > 1.455) return blend('top', 'skin', smooth(1.455, 1.485, y));
    if (o.shirt && nz > 0.4 && Math.abs(dx) < 0.04 && y > 1.3) return blend('top', 'shirt', 1);
    if (y < 0.975) return blend('pants', 'pants');
    return blend('top', 'top');
  };
const legRegion: RegionFn = () => blend('pants', 'pants');
const armRegion =
  (o: BodyOptions): RegionFn =>
  (y) => {
    if (y < 0.96) return blend('hand', 'hand');
    if (y < 0.975) return blend('hand', 'trim', y > 0.955 ? 1 : 0);
    if (y < 1.0) return blend('trim', 'sleeve', y > 0.995 ? 1 : 0);
    void o;
    return blend('sleeve', 'sleeve');
  };

export function buildBodyGeometry(o: BodyOptions): THREE.BufferGeometry {
  const b = new Builder();
  b.tube(smoothKeys(TORSO_KEYS, 2), 16, TORSO, torsoRegion(o), torsoAo);
  for (const [s, x] of [
    ['L', -1],
    ['R', 1],
  ] as const) {
    b.tube(smoothKeys(legKeys(x * LEG_X), 1), 12, legChain(s), legRegion, legAo);
    b.tube(smoothKeys(armKeys(x * ARM_X), 1), 10, armChain(s), armRegion(o), armAo);
    hand(b, s, x);
  }
  buildClothing(b, o);
  return b.build();
}

/** Fist: palm, curled fingers, thumb (the grip axis is z, so a weapon along +z sits in it). */
function hand(b: Builder, s: 'L' | 'R', x: number): void {
  const wf = single(`hand${s}`);
  const hx = x * ARM_X * 1.06;
  const ao: AoFn = (y) => 0.85 + 0.15 * smooth(0.78, 0.9, y);
  b.ell([hx, 0.882, 0.004], [0.031, 0.042, 0.026], [0, 0, 0], wf, 'hand', ao);
  b.ell([hx, 0.836, 0.014], [0.03, 0.026, 0.033], [0.2, 0, 0], wf, 'hand', ao);
  b.ell([hx - x * 0.026, 0.878, 0.024], [0.012, 0.025, 0.013], [-0.5, 0, -x * 0.15], wf, 'hand');
  void boneIndex;
}

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
/** Write vertex colours from a region palette (call again to recolour, e.g. when armour is worn). */
export function paintBody(g: THREE.BufferGeometry, palette: Palette): void {
  const cols = REGIONS.map((r) => new THREE.Color(palette[r]));
  const a = g.getAttribute('regA');
  const bb = g.getAttribute('regB');
  const t = g.getAttribute('regT');
  const ao = g.getAttribute('ao');
  const c = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) {
    tmpA.copy(cols[a.getX(i)]!);
    tmpB.copy(cols[bb.getX(i)]!);
    tmpA.lerp(tmpB, t.getX(i)).multiplyScalar(ao.getX(i));
    c.setXYZ(i, tmpA.r, tmpA.g, tmpA.b);
  }
  c.needsUpdate = true;
}

export { radiusAt };
