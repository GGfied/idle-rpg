import * as THREE from 'three';
import type { Rig } from './figure3d';
import { ellipsoid, knobbed, mk, pv, taper, tube, type V3 } from './creatureGeo3d';
import { finish, frame } from './creatureCommon3d';
import { cm } from './creatureMats3d';
import { blade, weaponAt } from './creatureHumanoidParts3d';

export function buildSkeleton(): Rig {
  const { group, body, shape } = frame();
  const bone = cm('skeleton', 'bone');
  const dark = cm('skeleton', 'dark');
  const B = (p: THREE.Object3D, pts: V3[], r: number) =>
    mk(p, tube(pts, knobbed(r), 6, 6), bone, [0, 0, 0], [0, 0, 0], 'bone');
  // Spine, ribs, sternum, clavicles, pelvis.
  B(
    shape,
    [
      [0, 1.0, -0.04],
      [0, 1.2, -0.06],
      [0, 1.4, -0.04],
      [0, 1.5, -0.03],
    ],
    0.026,
  );
  for (let i = 0; i < 5; i++) {
    const y = 1.08 + i * 0.06;
    const R = 0.1 + 0.06 * Math.sin(((i + 0.6) / 5.4) * Math.PI);
    for (const s of [-1, 1]) {
      const o = pv(shape, 'rib', [0, y, -0.04 + 0.01]);
      o.rotation.y = Math.PI / 2;
      o.scale.x = s;
      const r = mk(
        o,
        new THREE.TorusGeometry(R, 0.0085, 4, 9, Math.PI * 0.86),
        bone,
        [0, 0, 0],
        [Math.PI / 2, 0, 0],
        'rib',
      );
      r.scale.set(1, 0.78, 1);
    }
  }
  B(
    shape,
    [
      [0, 1.4, 0.1],
      [0, 1.28, 0.12],
      [0, 1.14, 0.1],
    ],
    0.016,
  );
  for (const s of [-1, 1]) {
    B(
      shape,
      [
        [s * 0.03, 1.42, 0.04],
        [s * 0.12, 1.43, 0.03],
        [s * 0.2, 1.4, -0.01],
      ],
      0.014,
    );
    mk(
      shape,
      ellipsoid(0.11, 0.075, 0.055, 8, 6),
      bone,
      [s * 0.085, 0.98, -0.01],
      [0.2, s * 0.5, s * -0.3],
      'ilium',
    );
  }
  mk(shape, ellipsoid(0.05, 0.065, 0.04, 6, 4), bone, [0, 0.95, -0.05], [0, 0, 0], 'sacrum');
  // Skull.
  mk(shape, ellipsoid(0.095, 0.105, 0.11, 14, 10), bone, [0, 1.67, 0.0], [0, 0, 0], 'cranium');
  mk(shape, ellipsoid(0.07, 0.065, 0.065, 8, 6), bone, [0, 1.6, 0.065], [0, 0, 0], 'face');
  for (const s of [-1, 1]) {
    mk(
      shape,
      ellipsoid(0.033, 0.037, 0.03, 6, 4),
      dark,
      [s * 0.04, 1.66, 0.085],
      [0, 0, 0],
      'socket',
    );
    mk(
      shape,
      ellipsoid(0.03, 0.018, 0.03, 6, 5),
      bone,
      [s * 0.06, 1.615, 0.09],
      [0, 0, 0],
      'cheek',
    );
  }
  mk(shape, ellipsoid(0.014, 0.024, 0.02, 6, 5), dark, [0, 1.615, 0.118], [0, 0, 0], 'nasal');
  mk(
    shape,
    tube(
      [
        [-0.072, 1.585, 0.0],
        [-0.05, 1.535, 0.08],
        [0, 1.52, 0.105],
        [0.05, 1.535, 0.08],
        [0.072, 1.585, 0.0],
      ],
      taper(0.016, 0.016),
      6,
      12,
    ),
    bone,
    [0, 0, 0],
    [0, 0, 0],
    'jaw',
  );
  for (let i = 0; i < 2; i++) {
    const a = -0.4 + i * 0.8;
    mk(
      shape,
      ellipsoid(0.008, 0.013, 0.007, 4, 4),
      cm('any', 'eyeW'),
      [Math.sin(a) * 0.05, 1.575, 0.065 + Math.cos(a) * 0.04],
      [0, 0, 0],
      'tooth',
    );
  }
  // Limbs.
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const l = pv(shape, 'leg', [s * 0.1, 0.95, 0]);
    B(
      l,
      [
        [0, 0, 0],
        [0, -0.22, 0.01],
        [0, -0.44, 0.015],
      ],
      0.026,
    );
    mk(l, ellipsoid(0.04, 0.04, 0.04, 6, 4), bone, [0, -0.45, 0.015], [0, 0, 0], 'knee');
    B(
      l,
      [
        [0, -0.46, 0.015],
        [0, -0.7, 0.005],
        [0, -0.9, 0],
      ],
      0.022,
    );
    B(
      l,
      [
        [0.02 * s, -0.48, 0.0],
        [0.02 * s, -0.7, -0.01],
        [0.01 * s, -0.9, -0.01],
      ],
      0.01,
    );
    mk(l, ellipsoid(0.04, 0.022, 0.1, 6, 4), bone, [0, -0.93, 0.05], [0, 0, 0], 'foot');
    legs.push(l);
  }
  const arms: THREE.Object3D[] = [];
  const gear = new Map<string, THREE.Object3D>();
  for (const s of [-1, 1]) {
    const a = pv(shape, 'arm', [s * 0.2, 1.39, 0]);
    mk(a, ellipsoid(0.034, 0.034, 0.034, 6, 4), bone, [0, 0, 0], [0, 0, 0], 'shoulder');
    B(
      a,
      [
        [0, 0, 0],
        [0, -0.15, 0.005],
        [0, -0.3, 0.01],
      ],
      0.02,
    );
    mk(a, ellipsoid(0.03, 0.03, 0.03, 6, 4), bone, [0, -0.31, 0.01], [0, 0, 0], 'elbow');
    B(
      a,
      [
        [0, -0.32, 0.01],
        [0, -0.45, 0.04],
        [0, -0.56, 0.07],
      ],
      0.015,
    );
    B(
      a,
      [
        [0.016, -0.32, 0.0],
        [0.016, -0.45, 0.03],
        [0.012, -0.56, 0.065],
      ],
      0.01,
    );
    mk(a, ellipsoid(0.028, 0.045, 0.014, 6, 5), bone, [0, -0.6, 0.08], [0, 0, 0], 'hand');
    for (const fx of [-0.015, 0, 0.015])
      B(
        a,
        [
          [fx, -0.63, 0.08],
          [fx, -0.68, 0.09],
        ],
        0.005,
      );
    arms.push(a);
    if (s > 0) {
      const w = weaponAt(a, [0, -0.6, 0.08]);
      mk(
        w,
        blade(
          [
            [-0.024, 0],
            [0.024, 0],
            [0.026, 0.3],
            [0.018, 0.55],
            [0.0, 0.66],
            [-0.02, 0.5],
            [-0.024, 0.2],
          ],
          0.01,
        ),
        cm('skeleton', 'blade'),
        [0, 0, 0.1],
        [0, 0, 0],
        'blade',
      );
      mk(
        w,
        ellipsoid(0.06, 0.012, 0.012, 6, 4),
        cm('skeleton', 'blade'),
        [0, 0, 0.09],
        [0, 0, 0],
        'guard',
      );
      mk(
        w,
        tube(
          [
            [0, 0, -0.05],
            [0, 0, 0.085],
          ],
          taper(0.015, 0.013),
          6,
          3,
        ),
        cm('goblin', 'wood'),
        [0, 0, 0],
        [0, 0, 0],
        'grip',
      );
      gear.set('weapon', w);
    }
  }
  return finish(group, body, {
    legs,
    legPhase: [1, -1],
    arms,
    gear,
    height: 1.85,
    plan: 'humanoid',
  });
}
