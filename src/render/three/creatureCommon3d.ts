import * as THREE from 'three';
import type { Rig } from './figure3d';
import { ellipsoid, mk, pv, tube, taper, capped, type V3 } from './creatureGeo3d';
import { cm } from './creatureMats3d';

export interface Parts {
  legs?: THREE.Object3D[];
  legPhase?: number[];
  arms?: THREE.Object3D[];
  wings?: THREE.Object3D[];
  height: number;
  plan: Rig['plan'];
  gear?: Map<string, THREE.Object3D>;
}

/** Wrap a built body into the shared Rig contract that anim3d drives. */
export function finish(group: THREE.Group, body: THREE.Group, p: Parts): Rig {
  const rig: Rig = {
    group,
    body,
    legs: p.legs ?? [],
    legPhase: p.legPhase ?? (p.legs ?? []).map((_, i) => (i % 2 === 0 ? 1 : -1)),
    arms: p.arms ?? [],
    wings: p.wings ?? [],
    tool: null,
    height: p.height,
    plan: p.plan,
    squash: false,
  };
  if (p.gear) rig.gear = p.gear;
  return rig;
}

/** Group + body pivot + a scaled "shape" holder (so a creature can be authored at full size). */
export function frame(scale = 1): { group: THREE.Group; body: THREE.Group; shape: THREE.Group } {
  const group = new THREE.Group();
  const body = pv(group, 'body', [0, 0, 0]);
  const shape = pv(body, 'shape', [0, 0, 0]);
  shape.scale.setScalar(scale);
  return { group, body, shape };
}

/** Eye pair: glossy ball with a tiny highlight. */
export function eyes(
  p: THREE.Object3D,
  at: V3,
  r: number,
  yellow = false,
  mat?: THREE.Material,
): void {
  for (const s of [-1, 1])
    mk(
      p,
      ellipsoid(r, r, r * 0.8, 8, 6),
      mat ?? cm('any', yellow ? 'eyeY' : 'eye'),
      [at[0] * s, at[1], at[2]],
      [0, 0, 0],
      'eye',
    );
}

/** Tapering limb with a foot; hangs from a pivot at `hip`, swings about x. */
export function legPivot(
  parent: THREE.Object3D,
  hip: V3,
  path: V3[],
  r0: number,
  r1: number,
  mat: THREE.Material,
  foot: { mat: THREE.Material; size: V3; off?: V3 } | null,
): THREE.Group {
  const p = pv(parent, 'leg', hip);
  mk(p, tube(path, capped(taper(r0, r1), 0.08), 8, 12), mat, [0, 0, 0], [0, 0, 0], 'leg');
  if (foot) {
    const e = path[path.length - 1]!;
    const o = foot.off ?? [0, 0, 0.02];
    mk(
      p,
      ellipsoid(...foot.size, 8, 6),
      foot.mat,
      [e[0] + o[0], e[1] + o[1] + foot.size[1] * 0.6, e[2] + o[2]],
      [0, 0, 0],
      'foot',
    );
  }
  return p;
}

/** Diagonal-pair leg swing phase shared by the quadrupeds. */
export const QUAD_PHASE = [1, -1, -1, 1];
