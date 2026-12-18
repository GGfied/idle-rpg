import * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, mk, pv, taper, tube } from './creatureGeo3d';
import { eyes, finish, frame } from './creatureCommon3d';
import { cm } from './creatureMats3d';
import { blade, weaponAt } from './creatureHumanoidParts3d';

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
