import type * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, mk, taper, tube, type V3 } from './creatureGeo3d';
import { eyes, finish, frame, legPivot, QUAD_PHASE } from './creatureCommon3d';
import { cm } from './creatureMats3d';

export function buildWolf(): Rig {
  const { group, body, shape } = frame();
  const f = cm('wolf', 'fur');
  mk(shape, ellipsoid(0.17, 0.2, 0.4, 16, 12), f, [0, 0.58, -0.05], [0, 0, 0], 'body');
  mk(shape, ellipsoid(0.18, 0.23, 0.22, 14, 10), f, [0, 0.58, 0.2], [0, 0, 0], 'chest');
  mk(shape, ellipsoid(0.14, 0.16, 0.2, 12, 8), f, [0, 0.57, -0.36], [0, 0, 0], 'loin');
  mk(
    shape,
    tube(
      [
        [0, 0.62, 0.3],
        [0, 0.72, 0.46],
        [0, 0.73, 0.58],
      ],
      taper(0.14, 0.09),
      10,
      6,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'neck',
  );
  mk(shape, ellipsoid(0.17, 0.17, 0.15, 12, 10), f, [0, 0.66, 0.38], [0, 0, 0], 'ruff');
  mk(shape, ellipsoid(0.1, 0.1, 0.14, 12, 10), f, [0, 0.73, 0.64], [0.1, 0, 0], 'head');
  mk(
    shape,
    tube(
      [
        [0, 0.71, 0.72],
        [0, 0.66, 0.84],
        [0, 0.63, 0.94],
      ],
      capped(taper(0.068, 0.04), 0.06),
      8,
      8,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'snout',
  );
  mk(
    shape,
    ellipsoid(0.03, 0.025, 0.03, 8, 6),
    cm('wolf', 'nose'),
    [0, 0.64, 0.96],
    [0, 0, 0],
    'nose',
  );
  mk(
    shape,
    tube(
      [
        [0, 0.61, 0.76],
        [0, 0.585, 0.88],
        [0, 0.6, 0.95],
      ],
      taper(0.028, 0.015),
      6,
      6,
      0.6,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'jaw',
  );
  for (const s of [-1, 1]) {
    mk(
      shape,
      tube(
        [
          [s * 0.06, 0.8, 0.58],
          [s * 0.075, 0.9, 0.56],
          [s * 0.07, 0.99, 0.53],
        ],
        capped(taper(0.05, 0.004), 0.05),
        6,
        6,
        0.4,
      ),
      f,
      [0, 0, 0],
      [0, 0, 0],
      'ear',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.03, 0.615, 0.93],
          [s * 0.03, 0.585, 0.93],
        ],
        taper(0.009, 0.001),
        4,
        2,
      ),
      cm('wolf', 'fang'),
      [0, 0, 0],
      [0, 0, 0],
      'fang',
    );
  }
  eyes(shape, [0.07, 0.77, 0.71], 0.015, true);
  mk(
    shape,
    tube(
      [
        [0, 0.62, -0.46],
        [0, 0.52, -0.68],
        [0, 0.34, -0.84],
        [0, 0.18, -0.9],
      ],
      (t) => 0.05 + 0.05 * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (1 - t * 0.3),
      8,
      14,
    ),
    f,
    [0, 0, 0],
    [0, 0, 0],
    'tail',
  );
  const legs: THREE.Object3D[] = [];
  for (const [x, z, back] of [
    [-0.1, 0.24, 0],
    [0.1, 0.24, 0],
    [-0.1, -0.32, 1],
    [0.1, -0.32, 1],
  ] as const) {
    const path: V3[] = back
      ? [
          [0, 0, 0],
          [0, -0.2, 0.06],
          [0, -0.3, -0.05],
          [0, -0.5, 0.0],
        ]
      : [
          [0, 0, 0],
          [0, -0.22, 0.03],
          [0, -0.5, 0.0],
        ];
    legs.push(
      legPivot(shape, [x, 0.5, z], path, back ? 0.07 : 0.06, 0.028, f, {
        mat: f,
        size: [0.04, 0.025, 0.065],
      }),
    );
  }
  return finish(group, body, { legs, legPhase: QUAD_PHASE, height: 1.0, plan: 'quadruped' });
}
