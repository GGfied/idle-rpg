import type * as THREE from 'three';
import type { Rig } from './figure3d';
import { ellipsoid, mk, taper, tube } from './creatureGeo3d';
import { eyes, finish, frame, legPivot, QUAD_PHASE } from './creatureCommon3d';
import { cm } from './creatureMats3d';

export function buildCow(): Rig {
  const { group, body, shape } = frame(0.55);
  const h = cm('cow', 'hide');
  const pink = cm('cow', 'pink');
  mk(shape, ellipsoid(0.36, 0.4, 0.78, 18, 14), h, [0, 0.95, 0], [0, 0, 0], 'body');
  mk(shape, ellipsoid(0.34, 0.38, 0.36, 14, 10), h, [0, 0.93, 0.42], [0, 0, 0], 'chest');
  mk(shape, ellipsoid(0.34, 0.36, 0.34, 14, 10), h, [0, 0.97, -0.42], [0, 0, 0], 'rump');
  mk(
    shape,
    tube(
      [
        [0, 1.0, 0.55],
        [0, 1.08, 0.82],
        [0, 1.0, 1.0],
      ],
      taper(0.21, 0.15),
      10,
      8,
    ),
    h,
    [0, 0, 0],
    [0, 0, 0],
    'neck',
  );
  mk(shape, ellipsoid(0.16, 0.19, 0.27, 14, 10), h, [0, 0.9, 1.1], [0.55, 0, 0], 'head');
  mk(shape, ellipsoid(0.13, 0.11, 0.11, 12, 8), pink, [0, 0.74, 1.27], [0.55, 0, 0], 'muzzle');
  for (const s of [-1, 1]) {
    mk(
      shape,
      ellipsoid(0.12, 0.03, 0.07, 10, 6),
      h,
      [s * 0.22, 1.0, 1.0],
      [0, s * -0.2, s * 0.3],
      'ear',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.1, 1.04, 1.05],
          [s * 0.22, 1.1, 1.05],
          [s * 0.31, 1.24, 1.07],
        ],
        taper(0.035, 0.006),
        6,
        8,
      ),
      cm('cow', 'horn'),
      [0, 0, 0],
      [0, 0, 0],
      'horn',
    );
    mk(
      shape,
      ellipsoid(0.014, 0.014, 0.012, 6, 4),
      cm('cow', 'hoof'),
      [s * 0.04, 0.72, 1.35],
      [0, 0, 0],
      'nostril',
    );
  }
  eyes(shape, [0.14, 0.95, 1.18], 0.022);
  mk(shape, ellipsoid(0.12, 0.1, 0.15, 12, 8), pink, [0, 0.58, -0.42], [0, 0, 0], 'udder');
  for (const [x, z] of [
    [-0.04, -0.37],
    [0.04, -0.37],
    [-0.04, -0.47],
    [0.04, -0.47],
  ] as const)
    mk(
      shape,
      tube(
        [
          [x, 0.52, z],
          [x, 0.44, z],
        ],
        taper(0.016, 0.01),
        5,
        2,
      ),
      pink,
      [0, 0, 0],
      [0, 0, 0],
      'teat',
    );
  mk(
    shape,
    tube(
      [
        [0, 1.2, -0.72],
        [0, 0.95, -0.84],
        [0, 0.55, -0.86],
      ],
      taper(0.03, 0.014),
      6,
      10,
    ),
    h,
    [0, 0, 0],
    [0, 0, 0],
    'tail',
  );
  mk(
    shape,
    ellipsoid(0.04, 0.1, 0.04, 8, 6),
    cm('cow', 'hoof'),
    [0, 0.46, -0.86],
    [0, 0, 0],
    'tuft',
  );
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-0.22, 0.5],
    [0.22, 0.5],
    [-0.22, -0.5],
    [0.22, -0.5],
  ] as const)
    legs.push(
      legPivot(
        shape,
        [x, 0.68, z],
        [
          [0, 0, 0],
          [0, -0.32, z < 0 ? -0.03 : 0.02],
          [0, -0.66, 0],
        ],
        0.11,
        0.055,
        h,
        { mat: cm('cow', 'hoof'), size: [0.065, 0.05, 0.08], off: [0, -0.02, 0.01] },
      ),
    );
  return finish(group, body, {
    legs,
    legPhase: QUAD_PHASE,
    height: 1.45 * 0.55,
    plan: 'quadruped',
  });
}

export function buildBoar(): Rig {
  const { group, body, shape } = frame(0.55);
  const f = cm('hill_boar', 'fur');
  const hoof = cm('hill_boar', 'hoof');
  mk(shape, ellipsoid(0.34, 0.38, 0.44, 16, 12), f, [0, 0.7, 0.25], [0, 0, 0], 'shoulder');
  mk(shape, ellipsoid(0.3, 0.33, 0.42, 14, 10), f, [0, 0.62, -0.02], [0, 0, 0], 'belly');
  mk(shape, ellipsoid(0.3, 0.32, 0.38, 14, 10), f, [0, 0.58, -0.32], [0, 0, 0], 'haunch');
  mk(shape, ellipsoid(0.2, 0.21, 0.28, 14, 10), f, [0, 0.58, 0.74], [0.3, 0, 0], 'head');
  mk(
    shape,
    tube(
      [
        [0, 0.52, 0.88],
        [0, 0.44, 1.08],
      ],
      taper(0.14, 0.1),
      10,
      3,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'snout',
  );
  mk(
    shape,
    ellipsoid(0.105, 0.09, 0.04, 10, 8),
    cm('hill_boar', 'snout'),
    [0, 0.43, 1.1],
    [0.2, 0, 0],
    'disc',
  );
  for (const s of [-1, 1]) {
    mk(
      shape,
      ellipsoid(0.014, 0.014, 0.01, 6, 4),
      hoof,
      [s * 0.035, 0.43, 1.135],
      [0, 0, 0],
      'nostril',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.09, 0.4, 0.95],
          [s * 0.15, 0.35, 1.08],
          [s * 0.17, 0.48, 1.16],
        ],
        taper(0.034, 0.005),
        6,
        8,
      ),
      cm('hill_boar', 'tusk'),
      [0, 0, 0],
      [0, 0, 0],
      'tusk',
    );
    mk(
      shape,
      ellipsoid(0.07, 0.11, 0.02, 8, 6),
      f,
      [s * 0.15, 0.78, 0.64],
      [-0.4, 0, s * 0.6],
      'ear',
    );
  }
  eyes(shape, [0.13, 0.63, 0.86], 0.018);
  for (let i = 0; i < 10; i++) {
    const z = 0.55 - i * 0.11;
    const y = 1.03 - Math.abs(z - 0.3) * 0.18 - (z < 0 ? 0.12 : 0);
    mk(
      shape,
      tube(
        [
          [0, y - 0.03, z],
          [0, y + 0.1, z - 0.07],
        ],
        taper(0.04, 0.004),
        5,
        2,
      ),
      f,
      [0, 0, 0],
      [0, 0, 0],
      'bristle',
    );
  }
  mk(
    shape,
    tube(
      [
        [0, 0.8, -0.66],
        [0.04, 0.9, -0.76],
        [0.0, 0.96, -0.7],
        [-0.03, 0.92, -0.66],
      ],
      taper(0.025, 0.008),
      5,
      8,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'tail',
  );
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-0.19, 0.4],
    [0.19, 0.4],
    [-0.18, -0.4],
    [0.18, -0.4],
  ] as const)
    legs.push(
      legPivot(
        shape,
        [x, 0.42, z],
        [
          [0, 0, 0],
          [0, -0.2, 0],
          [0, -0.42, 0.01],
        ],
        0.09,
        0.045,
        f,
        { mat: hoof, size: [0.055, 0.04, 0.065] },
      ),
    );
  return finish(group, body, {
    legs,
    legPhase: QUAD_PHASE,
    height: 1.08 * 0.55,
    plan: 'quadruped',
  });
}
