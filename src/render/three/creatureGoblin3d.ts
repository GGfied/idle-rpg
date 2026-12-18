import * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, mk, pv, taper, tube } from './creatureGeo3d';
import { finish, frame } from './creatureCommon3d';
import { cm } from './creatureMats3d';
import { blade, weaponAt, pointedEar } from './creatureHumanoidParts3d';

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
