import type * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, mk, pv, taper, tube, type V3 } from './creatureGeo3d';
import { eyes, finish, frame, legPivot } from './creatureCommon3d';
import { cm } from './creatureMats3d';

const QUAD_PHASE = [1, -1, -1, 1];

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
