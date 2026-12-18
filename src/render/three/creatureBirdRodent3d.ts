import type * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, mk, pv, taper, tube } from './creatureGeo3d';
import { eyes, finish, frame, legPivot, QUAD_PHASE } from './creatureCommon3d';
import { cm } from './creatureMats3d';

export function buildChicken(): Rig {
  const { group, body, shape } = frame();
  const f = cm('chicken', 'body');
  mk(shape, ellipsoid(0.15, 0.15, 0.23, 16, 12), f, [0, 0.36, 0], [-0.3, 0, 0], 'body');
  mk(shape, ellipsoid(0.13, 0.13, 0.12, 12, 8), f, [0, 0.35, 0.14], [0, 0, 0], 'breast');
  mk(
    shape,
    tube(
      [
        [0, 0.42, 0.12],
        [0, 0.55, 0.19],
        [0, 0.65, 0.19],
      ],
      taper(0.075, 0.042),
      10,
      8,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'neck',
  );
  mk(shape, ellipsoid(0.055, 0.06, 0.07, 12, 8), f, [0, 0.67, 0.21], [0, 0, 0], 'head');
  const beak = cm('chicken', 'beak');
  mk(
    shape,
    tube(
      [
        [0, 0.665, 0.25],
        [0, 0.655, 0.33],
      ],
      taper(0.026, 0.003),
      6,
      2,
      0.7,
    ),
    beak,
    [0, 0, 0],
    [0, 0, 0],
    'beak',
  );
  mk(
    shape,
    tube(
      [
        [0, 0.65, 0.25],
        [0, 0.642, 0.31],
      ],
      taper(0.02, 0.003),
      6,
      2,
      0.7,
    ),
    beak,
    [0, 0, 0],
    [0, 0, 0],
    'beak',
  );
  const comb = cm('chicken', 'comb');
  for (const [z, y, s] of [
    [0.17, 0.725, 0.026],
    [0.205, 0.745, 0.034],
    [0.24, 0.73, 0.028],
  ] as const)
    mk(shape, ellipsoid(0.012, s, 0.018, 8, 6), comb, [0, y, z], [0, 0, 0], 'comb');
  mk(shape, ellipsoid(0.011, 0.03, 0.016, 8, 6), comb, [0, 0.61, 0.265], [0, 0, 0], 'wattle');
  eyes(shape, [0.047, 0.68, 0.23], 0.011);
  const tail = cm('chicken', 'tail');
  for (let i = -2; i <= 2; i++)
    mk(
      shape,
      ellipsoid(0.028, 0.1, 0.01, 8, 8),
      tail,
      [i * 0.035, 0.47 + (2 - Math.abs(i)) * 0.01, -0.27],
      [-1.0 - Math.abs(i) * 0.06, 0, i * 0.3],
      'tail',
    );
  const legMat = cm('chicken', 'leg');
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const l = legPivot(
      shape,
      [s * 0.065, 0.27, 0.02],
      [
        [0, 0, 0],
        [0, -0.14, 0.02],
        [0, -0.27, 0],
      ],
      0.016,
      0.01,
      legMat,
      null,
    );
    for (const tx of [-0.03, 0, 0.03])
      mk(
        l,
        tube(
          [
            [0, -0.268, 0],
            [tx * 0.6, -0.272, 0.04],
            [tx, -0.272, 0.075],
          ],
          taper(0.008, 0.004),
          4,
          3,
        ),
        legMat,
        [0, 0, 0],
        [0, 0, 0],
        'toe',
      );
    mk(
      l,
      tube(
        [
          [0, -0.268, 0],
          [0, -0.272, -0.04],
        ],
        taper(0.008, 0.004),
        4,
        2,
      ),
      legMat,
      [0, 0, 0],
      [0, 0, 0],
      'toe',
    );
    legs.push(l);
  }
  const wings: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const w = pv(body, 'wing', [s * 0.14, 0.45, 0.02]);
    w.userData.side = s;
    mk(w, ellipsoid(0.022, 0.11, 0.17, 10, 8), f, [s * 0.008, -0.07, -0.02], [0, 0, 0], 'wing');
    shape.add(w);
    wings.push(w);
  }
  return finish(group, body, { legs, legPhase: [1, -1], wings, height: 0.78, plan: 'bird' });
}

export function buildRat(): Rig {
  const { group, body, shape } = frame();
  const fur = cm('rat', 'fur');
  const skin = cm('rat', 'skin');
  mk(shape, ellipsoid(0.19, 0.19, 0.27, 16, 12), fur, [0, 0.27, -0.12], [0, 0, 0], 'rump');
  mk(shape, ellipsoid(0.15, 0.16, 0.23, 14, 10), fur, [0, 0.3, 0.1], [0.12, 0, 0], 'chest');
  mk(shape, ellipsoid(0.095, 0.09, 0.13, 12, 8), fur, [0, 0.27, 0.3], [0.2, 0, 0], 'head');
  mk(
    shape,
    tube(
      [
        [0, 0.26, 0.36],
        [0, 0.23, 0.48],
        [0, 0.18, 0.6],
      ],
      capped(taper(0.07, 0.014), 0.08),
      8,
      8,
    ),
    fur,
    [0, 0, 0],
    [0, 0, 0],
    'snout',
  );
  mk(shape, ellipsoid(0.022, 0.018, 0.02, 8, 6), skin, [0, 0.18, 0.61], [0, 0, 0], 'nose');
  for (const s of [-1, 1]) {
    mk(
      shape,
      ellipsoid(0.065, 0.07, 0.012, 10, 8),
      skin,
      [s * 0.075, 0.355, 0.26],
      [0.1, s * 0.5, s * 0.3],
      'ear',
    );
    mk(
      shape,
      ellipsoid(0.007, 0.022, 0.006, 6, 4),
      cm('any', 'eyeW'),
      [s * 0.012, 0.165, 0.585],
      [0, 0, 0],
      'tooth',
    );
    for (const wy of [-0.015, 0, 0.015])
      mk(
        shape,
        tube(
          [
            [s * 0.02, 0.205 + wy, 0.55],
            [s * 0.1, 0.2 + wy * 2, 0.56],
            [s * 0.16, 0.19 + wy * 3, 0.52],
          ],
          taper(0.003, 0.001),
          3,
          3,
        ),
        cm('any', 'eyeW'),
        [0, 0, 0],
        [0, 0, 0],
        'whisker',
      );
  }
  eyes(shape, [0.062, 0.31, 0.36], 0.016);
  mk(
    shape,
    tube(
      [
        [0, 0.25, -0.34],
        [0, 0.17, -0.55],
        [0, 0.07, -0.72],
        [0.12, 0.035, -0.9],
        [0.2, 0.03, -1.05],
      ],
      taper(0.03, 0.006),
      6,
      18,
    ),
    skin,
    [0, 0, 0],
    [0, 0, 0],
    'tail',
  );
  const legs: THREE.Object3D[] = [];
  for (const [x, z, r] of [
    [-0.11, 0.14, 0.04],
    [0.11, 0.14, 0.04],
    [-0.13, -0.16, 0.06],
    [0.13, -0.16, 0.06],
  ] as const)
    legs.push(
      legPivot(
        shape,
        [x, 0.2, z],
        [
          [0, 0, 0],
          [0, -0.1, z < 0 ? -0.04 : 0.03],
          [0, -0.2, 0],
        ],
        r,
        0.02,
        fur,
        { mat: skin, size: [0.03, 0.014, 0.05] },
      ),
    );
  return finish(group, body, { legs, legPhase: QUAD_PHASE, height: 0.55, plan: 'quadruped' });
}
