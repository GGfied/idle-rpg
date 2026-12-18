import * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, knobbed, mk, pv, taper, tube, type V3 } from './creatureGeo3d';
import { eyes, finish, frame } from './creatureCommon3d';
import { cm } from './creatureMats3d';

type Mat = THREE.Material;

/** Flat blade from a 2D outline (x width, y length), extruded and bevelled, lying along +z. */
function blade(pts: [number, number][], thick: number): THREE.BufferGeometry {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: thick * 0.5,
    bevelThickness: thick * 0.5,
    bevelSegments: 1,
    steps: 1,
  });
  g.translate(0, 0, -thick / 2);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Weapon pivot at the hand (anim3d swings it); the mesh holds the rest pose. */
function weaponAt(arm: THREE.Object3D, hand: V3): THREE.Group {
  return pv(arm, 'weapon', hand);
}

function pointedEar(p: THREE.Object3D, side: number, at: V3, len: number, m: Mat, rot: V3): void {
  const e = mk(
    p,
    ellipsoid(len, len * 0.1, len * 0.5, 12, 8, (v) => {
      const k = 1 - Math.max(0, v.x / len) * 0.88;
      v.y *= k;
      v.z *= k;
    }),
    m,
    at,
    rot,
    'ear',
  );
  e.scale.x = side;
}

export function buildGoblin(): Rig {
  const { group, body, shape } = frame();
  const skin = cm('goblin', 'skin');
  const cloth = cm('goblin', 'cloth');
  mk(
    shape,
    tube(
      [
        [0, 0.5, 0],
        [0, 0.68, 0.06],
        [0, 0.88, 0.13],
      ],
      taper(0.13, 0.12),
      10,
      8,
    ),
    skin,
    [0, 0, 0],
    [0, 0, 0],
    'torso',
  );
  mk(shape, ellipsoid(0.16, 0.15, 0.15, 12, 10), skin, [0, 0.62, 0.07], [0, 0, 0], 'belly');
  mk(shape, ellipsoid(0.13, 0.12, 0.12, 10, 8), skin, [0, 0.85, -0.03], [0, 0, 0], 'hump');
  mk(
    shape,
    new THREE.CylinderGeometry(0.15, 0.2, 0.22, 14, 1, true),
    cloth,
    [0, 0.45, 0.03],
    [0.1, 0, 0],
    'loincloth',
  );
  mk(shape, ellipsoid(0.085, 0.13, 0.012, 8, 6), cloth, [0, 0.36, 0.17], [0.15, 0, 0], 'flap');
  mk(
    shape,
    new THREE.TorusGeometry(0.155, 0.015, 5, 16),
    cm('goblin', 'wood'),
    [0, 0.55, 0.04],
    [Math.PI / 2 + 0.1, 0, 0],
    'belt',
  );
  mk(
    shape,
    tube(
      [
        [0, 0.88, 0.12],
        [0, 0.94, 0.17],
      ],
      taper(0.06, 0.05),
      8,
      2,
    ),
    skin,
    [0, 0, 0],
    [0, 0, 0],
    'neck',
  );
  mk(shape, ellipsoid(0.14, 0.145, 0.14, 16, 12), skin, [0, 1.0, 0.2], [0.12, 0, 0], 'head');
  mk(shape, ellipsoid(0.095, 0.055, 0.085, 10, 8), skin, [0, 0.915, 0.26], [0, 0, 0], 'jaw');
  mk(
    shape,
    tube(
      [
        [0, 0.99, 0.32],
        [0, 0.97, 0.39],
        [0, 0.915, 0.405],
      ],
      capped(taper(0.032, 0.014), 0.06),
      8,
      6,
    ),
    skin,
    [0, 0, 0],
    [0, 0, 0],
    'nose',
  );
  mk(shape, ellipsoid(0.11, 0.028, 0.045, 10, 6), skin, [0, 1.045, 0.3], [0.3, 0, 0], 'brow');
  for (const s of [-1, 1]) {
    pointedEar(shape, s, [s * 0.12, 1.03, 0.19], 0.2, skin, [0.1, s * -0.35, s * 0.35]);
    mk(
      shape,
      ellipsoid(0.026, 0.026, 0.022, 8, 6),
      cm('any', 'eyeY'),
      [s * 0.058, 1.005, 0.315],
      [0, 0, 0],
      'eye',
    );
    mk(
      shape,
      ellipsoid(0.009, 0.014, 0.008, 6, 4),
      cm('any', 'eye'),
      [s * 0.058, 1.005, 0.335],
      [0, 0, 0],
      'pupil',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.04, 0.93, 0.3],
          [s * 0.045, 0.99, 0.33],
        ],
        capped(taper(0.014, 0.003), 0.1),
        5,
        3,
      ),
      cm('any', 'eyeW'),
      [0, 0, 0],
      [0, 0, 0],
      'tusk',
    );
  }
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const l = pv(shape, 'leg', [s * 0.085, 0.5, 0]);
    mk(
      l,
      tube(
        [
          [0, 0, 0],
          [0, -0.25, 0.05],
          [0, -0.48, 0],
        ],
        capped(taper(0.055, 0.034), 0.05),
        8,
        8,
      ),
      skin,
      [0, 0, 0],
      [0, 0, 0],
      'leg',
    );
    mk(l, ellipsoid(0.045, 0.03, 0.095, 8, 6), skin, [0, -0.47, 0.05], [0, 0, 0], 'foot');
    legs.push(l);
  }
  const arms: THREE.Object3D[] = [];
  const gear = new Map<string, THREE.Object3D>();
  for (const s of [-1, 1]) {
    const a = pv(shape, 'arm', [s * 0.19, 0.84, 0.05]);
    mk(
      a,
      tube(
        [
          [0, 0, 0],
          [0, -0.2, 0.04],
          [0, -0.4, 0.1],
        ],
        taper(0.042, 0.03),
        8,
        8,
      ),
      skin,
      [0, 0, 0],
      [0, 0, 0],
      'arm',
    );
    mk(a, ellipsoid(0.045, 0.045, 0.05, 8, 6), skin, [0, -0.42, 0.11], [0, 0, 0], 'hand');
    arms.push(a);
    if (s > 0) {
      const w = weaponAt(a, [0, -0.42, 0.11]);
      const steel = cm('goblin', 'blade');
      mk(
        w,
        blade(
          [
            [-0.02, 0],
            [0.02, 0],
            [0.025, 0.12],
            [0.075, 0.2],
            [0.07, 0.34],
            [0.0, 0.36],
            [-0.02, 0.1],
          ],
          0.012,
        ),
        steel,
        [0, 0, 0.05],
        [0, 0, 0],
        'blade',
      );
      mk(
        w,
        tube(
          [
            [0, 0, -0.08],
            [0, 0, 0.06],
          ],
          taper(0.016, 0.014),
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
    height: 1.3,
    plan: 'humanoid',
  });
}

export function buildBandit(): Rig {
  const { group, body, shape } = frame();
  const skin = cm('bandit', 'skin');
  const cloth = cm('bandit', 'cloth');
  const vest = cm('bandit', 'vest');
  const rag = cm('bandit', 'rag');
  const boot = cm('bandit', 'boot');
  mk(
    shape,
    ellipsoid(0.18, 0.13, 0.12, 12, 8),
    cm('bandit', 'pants'),
    [0, 0.98, 0],
    [0, 0, 0],
    'pelvis',
  );
  mk(
    shape,
    tube(
      [
        [0, 1.0, 0],
        [0, 1.2, 0],
        [0, 1.42, 0],
      ],
      (t) => 0.16 + 0.03 * Math.sin(t * Math.PI),
      12,
      8,
      0.66,
    ),
    cloth,
    [0, 0, 0],
    [0, 0, 0],
    'tunic',
  );
  mk(
    shape,
    tube(
      [
        [0, 1.1, 0.005],
        [0, 1.26, 0.005],
        [0, 1.41, 0.005],
      ],
      (t) => 0.178 + 0.03 * Math.sin(t * Math.PI),
      12,
      8,
      0.7,
    ),
    vest,
    [0, 0, 0],
    [0, 0, 0],
    'vest',
  );
  mk(
    shape,
    new THREE.TorusGeometry(0.175, 0.02, 5, 16),
    cm('bandit', 'grip'),
    [0, 1.04, 0],
    [Math.PI / 2, 0, 0],
    'belt',
  ).scale.set(1, 0.7, 1);
  mk(
    shape,
    ellipsoid(0.03, 0.025, 0.012, 6, 4),
    cm('bandit', 'steel'),
    [0, 1.04, 0.125],
    [0, 0, 0],
    'buckle',
  );
  mk(
    shape,
    tube(
      [
        [0, 1.42, 0],
        [0, 1.52, 0.01],
      ],
      taper(0.06, 0.055),
      8,
      2,
    ),
    skin,
    [0, 0, 0],
    [0, 0, 0],
    'neck',
  );
  mk(
    shape,
    new THREE.TorusGeometry(0.085, 0.034, 6, 16),
    rag,
    [0, 1.49, 0.01],
    [Math.PI / 2 - 0.2, 0, 0],
    'scarf',
  );
  mk(shape, ellipsoid(0.095, 0.115, 0.105, 16, 12), skin, [0, 1.65, 0.01], [0, 0, 0], 'head');
  mk(shape, ellipsoid(0.02, 0.033, 0.03, 8, 6), skin, [0, 1.64, 0.11], [0.3, 0, 0], 'nose');
  mk(shape, ellipsoid(0.07, 0.018, 0.03, 8, 6), skin, [0, 1.685, 0.085], [0.2, 0, 0], 'brow');
  mk(
    shape,
    ellipsoid(0.03, 0.008, 0.01, 6, 4),
    cm('any', 'mouth'),
    [0, 1.595, 0.098],
    [0, 0, 0],
    'mouth',
  );
  eyes(shape, [0.037, 1.665, 0.095], 0.011);
  for (const s of [-1, 1])
    mk(shape, ellipsoid(0.012, 0.03, 0.022, 6, 4), skin, [s * 0.097, 1.65, 0.0], [0, 0, 0], 'ear');
  mk(
    shape,
    ellipsoid(0.103, 0.065, 0.113, 14, 8, (v) => {
      if (v.y < 0) v.y *= 0.4;
    }),
    rag,
    [0, 1.705, 0.005],
    [-0.12, 0, 0],
    'bandana',
  );
  mk(
    shape,
    new THREE.TorusGeometry(0.099, 0.016, 5, 16),
    rag,
    [0, 1.69, 0.008],
    [Math.PI / 2 - 0.12, 0, 0],
    'band',
  );
  for (const s of [-1, 1])
    mk(
      shape,
      tube(
        [
          [s * 0.02, 1.7, -0.1],
          [s * 0.05, 1.66, -0.15],
          [s * 0.07, 1.6, -0.17],
        ],
        capped(taper(0.016, 0.004), 0.06),
        5,
        6,
        0.4,
      ),
      rag,
      [0, 0, 0],
      [0, 0, 0],
      'knot',
    );
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const l = pv(shape, 'leg', [s * 0.095, 0.97, 0]);
    mk(
      l,
      tube(
        [
          [0, 0, 0],
          [0, -0.45, 0.02],
          [0, -0.88, 0],
        ],
        taper(0.085, 0.052),
        10,
        8,
      ),
      cm('bandit', 'pants'),
      [0, 0, 0],
      [0, 0, 0],
      'leg',
    );
    mk(
      l,
      tube(
        [
          [0, -0.58, 0],
          [0, -0.93, 0],
        ],
        taper(0.062, 0.066),
        10,
        3,
      ),
      boot,
      [0, 0, 0],
      [0, 0, 0],
      'boot',
    );
    mk(l, ellipsoid(0.058, 0.045, 0.13, 10, 8), boot, [0, -0.91, 0.05], [0, 0, 0], 'foot');
    legs.push(l);
  }
  const arms: THREE.Object3D[] = [];
  const gear = new Map<string, THREE.Object3D>();
  for (const s of [-1, 1]) {
    const a = pv(shape, 'arm', [s * 0.235, 1.39, 0]);
    mk(a, ellipsoid(0.07, 0.07, 0.07, 8, 6), cloth, [0, 0, 0], [0, 0, 0], 'shoulder');
    mk(
      a,
      tube(
        [
          [0, 0, 0],
          [0, -0.28, 0.02],
          [0, -0.5, 0.07],
        ],
        taper(0.062, 0.046),
        8,
        8,
      ),
      cloth,
      [0, 0, 0],
      [0, 0, 0],
      'sleeve',
    );
    mk(a, ellipsoid(0.04, 0.05, 0.045, 8, 6), skin, [0, -0.55, 0.08], [0, 0, 0], 'hand');
    arms.push(a);
    if (s > 0) {
      const w = weaponAt(a, [0, -0.55, 0.08]);
      mk(
        w,
        blade(
          [
            [-0.022, 0],
            [0.022, 0],
            [0.02, 0.62],
            [0, 0.7],
            [-0.02, 0.62],
          ],
          0.01,
        ),
        cm('bandit', 'steel'),
        [0, 0, 0.1],
        [0, 0, 0],
        'blade',
      );
      mk(
        w,
        ellipsoid(0.07, 0.012, 0.012, 8, 6),
        cm('bandit', 'steel'),
        [0, 0, 0.09],
        [0, 0, 0],
        'guard',
      );
      mk(
        w,
        tube(
          [
            [0, 0, -0.06],
            [0, 0, 0.085],
          ],
          taper(0.016, 0.014),
          6,
          3,
        ),
        cm('bandit', 'grip'),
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
