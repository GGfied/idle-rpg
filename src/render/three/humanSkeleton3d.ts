import * as THREE from 'three';

/**
 * Shared humanoid skeleton for the realistic figure style: 19 bones, rest pose ~7.5 heads tall (1.8 units, feet at
 * y=0, facing +Z). Like the classic figures, "R" is the +x side. Every limb hangs straight down in the rest pose, so a
 * bone's identity rotation IS the rest pose (anim code can reset to rotation 0).
 */
export interface BoneDef {
  name: string;
  parent: string | null;
  /** Rest position in figure space (the joint). */
  at: [number, number, number];
}

export const FIGURE_HEIGHT = 1.8;

const HIP_X = 0.09;
const SHOULDER_X = 0.205;

function side(s: 'L' | 'R'): BoneDef[] {
  const x = s === 'R' ? 1 : -1;
  return [
    { name: `shoulder${s}`, parent: 'chest', at: [x * 0.06, 1.44, 0] },
    { name: `upperArm${s}`, parent: `shoulder${s}`, at: [x * SHOULDER_X, 1.43, 0] },
    { name: `lowerArm${s}`, parent: `upperArm${s}`, at: [x * (SHOULDER_X + 0.005), 1.18, 0] },
    { name: `hand${s}`, parent: `lowerArm${s}`, at: [x * (SHOULDER_X + 0.012), 0.92, 0] },
    { name: `upperLeg${s}`, parent: 'hips', at: [x * HIP_X, 0.93, 0] },
    { name: `lowerLeg${s}`, parent: `upperLeg${s}`, at: [x * HIP_X, 0.49, 0] },
    { name: `foot${s}`, parent: `lowerLeg${s}`, at: [x * HIP_X, 0.08, 0] },
  ];
}

export const BONE_DEFS: BoneDef[] = [
  { name: 'hips', parent: null, at: [0, 0.95, 0] },
  { name: 'spine', parent: 'hips', at: [0, 1.05, 0] },
  { name: 'chest', parent: 'spine', at: [0, 1.22, 0] },
  { name: 'neck', parent: 'chest', at: [0, 1.48, 0] },
  { name: 'head', parent: 'neck', at: [0, 1.56, 0] },
  ...side('L'),
  ...side('R'),
];

export const BONE_NAMES = BONE_DEFS.map((b) => b.name);
export const boneIndex = (name: string): number => BONE_NAMES.indexOf(name);

export interface HumanSkeleton {
  root: THREE.Bone;
  skeleton: THREE.Skeleton;
  bones: Record<string, THREE.Bone>;
}

/** Build the bone hierarchy (local positions = joint - parent joint) and a Skeleton with rest inverses. */
export function createHumanSkeleton(): HumanSkeleton {
  const bones: Record<string, THREE.Bone> = {};
  const world = new Map<string, THREE.Vector3>();
  let root!: THREE.Bone;
  for (const d of BONE_DEFS) {
    const b = new THREE.Bone();
    b.name = d.name;
    const w = new THREE.Vector3(...d.at);
    world.set(d.name, w);
    if (d.parent) {
      b.position.copy(w).sub(world.get(d.parent)!);
      bones[d.parent]!.add(b);
    } else {
      b.position.copy(w);
      root = b;
    }
    bones[d.name] = b;
  }
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONE_DEFS.map((d) => bones[d.name]!));
  return { root, skeleton, bones };
}
