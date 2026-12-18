import * as THREE from 'three';
import type { Rig } from './figure3d';
import { capped, ellipsoid, mk, pv, taper, tube, type V3 } from './creatureGeo3d';
import { finish, frame } from './creatureCommon3d';
import { cm } from './creatureMats3d';

export function buildSpider(): Rig {
  const { group, body, shape } = frame(0.8);
  const ch = cm('giant_spider', 'chitin');
  const fang = cm('giant_spider', 'fang');
  const eye = cm('giant_spider', 'eye');
  mk(shape, ellipsoid(0.18, 0.13, 0.21, 16, 12), ch, [0, 0.36, 0.14], [0, 0, 0], 'cephalothorax');
  mk(shape, ellipsoid(0.27, 0.24, 0.34, 18, 14), ch, [0, 0.43, -0.3], [-0.25, 0, 0], 'abdomen');
  mk(shape, ellipsoid(0.07, 0.06, 0.07, 8, 6), ch, [0, 0.37, -0.06], [0, 0, 0], 'pedicel');
  for (const s of [-1, 1]) {
    mk(
      shape,
      ellipsoid(0.045, 0.05, 0.06, 8, 6),
      ch,
      [s * 0.05, 0.32, 0.33],
      [0, 0, 0],
      'chelicera',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.05, 0.3, 0.36],
          [s * 0.05, 0.2, 0.43],
          [s * 0.035, 0.1, 0.4],
        ],
        capped(taper(0.028, 0.004), 0.05),
        6,
        8,
      ),
      fang,
      [0, 0, 0],
      [0, 0, 0],
      'fang',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.07, 0.34, 0.32],
          [s * 0.12, 0.27, 0.5],
          [s * 0.08, 0.2, 0.62],
        ],
        taper(0.022, 0.01),
        6,
        8,
      ),
      ch,
      [0, 0, 0],
      [0, 0, 0],
      'palp',
    );
    mk(shape, ellipsoid(0.026, 0.026, 0.022, 8, 6), eye, [s * 0.05, 0.42, 0.33], [0, 0, 0], 'eye');
    mk(shape, ellipsoid(0.017, 0.017, 0.015, 8, 6), eye, [s * 0.1, 0.4, 0.29], [0, 0, 0], 'eye');
    mk(shape, ellipsoid(0.012, 0.012, 0.01, 6, 4), eye, [s * 0.03, 0.455, 0.3], [0, 0, 0], 'eye');
    mk(shape, ellipsoid(0.012, 0.012, 0.01, 6, 4), eye, [s * 0.075, 0.45, 0.27], [0, 0, 0], 'eye');
  }
  const legs: THREE.Object3D[] = [];
  const phase: number[] = [];
  const yaws = [0.55, 1.15, 1.85, 2.5];
  const reach = [1.0, 1.05, 1.0, 0.95];
  for (const s of [-1, 1])
    yaws.forEach((ya, i) => {
      const holder = pv(shape, 'legYaw', [s * 0.1, 0.36, 0.12 - i * 0.1]);
      holder.rotation.y = s * ya;
      const leg = pv(holder, 'leg', [0, 0, 0]);
      const k = reach[i]!;
      const path: V3[] = [
        [0, 0, 0],
        [0, 0.17, 0.2],
        [0, 0.3, 0.4 * k],
        [0, 0.2, 0.68 * k],
        [0, -0.08, 0.92 * k],
        [0, -0.34, 1.02 * k],
      ];
      mk(leg, tube(path, capped(taper(0.04, 0.01), 0.04), 6, 16), ch, [0, 0, 0], [0, 0, 0], 'leg');
      legs.push(leg);
      phase.push((i + (s > 0 ? 1 : 0)) % 2 === 0 ? 1 : -1);
    });
  return finish(group, body, { legs, legPhase: phase, height: 0.65 * 0.8, plan: 'quadruped' });
}

/** Bat wing membrane in wing-local space (+x outward); returns membrane geometry plus finger tip points. */
function membrane(): { geo: THREE.BufferGeometry; wrist: V3; tips: V3[] } {
  const S: V3 = [0.0, 0, 0.09];
  const W: V3 = [0.3, 0.14, 0.05];
  const tips: V3[] = [
    [0.78, 0.04, 0.22],
    [0.92, -0.06, 0.0],
    [0.8, -0.16, -0.22],
  ];
  const B: V3 = [0.02, -0.14, -0.2];
  const ring: V3[] = [S, tips[0]!];
  const sag = (a: V3, b: V3): V3 => [
    (a[0] + b[0]) / 2 + (W[0] - (a[0] + b[0]) / 2) * 0.22,
    (a[1] + b[1]) / 2 - 0.02,
    (a[2] + b[2]) / 2 + (W[2] - (a[2] + b[2]) / 2) * 0.22,
  ];
  ring.push(
    sag(tips[0]!, tips[1]!),
    tips[1]!,
    sag(tips[1]!, tips[2]!),
    tips[2]!,
    sag(tips[2]!, B),
    B,
  );
  const pos: number[] = [...W];
  const uv: number[] = [W[0] / 1.0, (W[2] + 0.25) / 0.5];
  for (const p of ring) {
    pos.push(...p);
    uv.push(p[0] / 1.0, (p[2] + 0.25) / 0.5);
  }
  const idx: number[] = [];
  for (let i = 1; i <= ring.length; i++) idx.push(0, i, (i % ring.length) + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, wrist: W, tips };
}

export function buildBat(): Rig {
  const { group, body, shape } = frame();
  const f = cm('cave_bat', 'fur');
  const bone = cm('cave_bat', 'bone');
  const fang = cm('cave_bat', 'fang');
  mk(shape, ellipsoid(0.1, 0.1, 0.16, 14, 10), f, [0, 0.9, 0], [-0.2, 0, 0], 'body');
  mk(shape, ellipsoid(0.066, 0.062, 0.07, 12, 8), f, [0, 0.97, 0.16], [0, 0, 0], 'head');
  mk(shape, ellipsoid(0.034, 0.028, 0.045, 8, 6), f, [0, 0.95, 0.225], [0, 0, 0], 'snout');
  mk(
    shape,
    ellipsoid(0.012, 0.01, 0.008, 6, 4),
    cm('cave_bat', 'bone'),
    [0, 0.955, 0.265],
    [0, 0, 0],
    'nose',
  );
  for (const s of [-1, 1]) {
    mk(
      shape,
      tube(
        [
          [s * 0.035, 1.01, 0.14],
          [s * 0.065, 1.1, 0.12],
          [s * 0.08, 1.17, 0.09],
        ],
        capped(taper(0.045, 0.004), 0.04),
        8,
        8,
        0.25,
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
          [s * 0.012, 0.93, 0.255],
          [s * 0.012, 0.9, 0.26],
        ],
        taper(0.006, 0.001),
        4,
        2,
      ),
      fang,
      [0, 0, 0],
      [0, 0, 0],
      'fang',
    );
    mk(
      shape,
      tube(
        [
          [s * 0.04, 0.83, -0.02],
          [s * 0.05, 0.76, 0.0],
          [s * 0.04, 0.72, 0.03],
        ],
        taper(0.012, 0.004),
        4,
        4,
      ),
      bone,
      [0, 0, 0],
      [0, 0, 0],
      'foot',
    );
  }
  const eyeM = cm('any', 'eyeY');
  for (const s of [-1, 1])
    mk(shape, ellipsoid(0.012, 0.012, 0.01, 6, 4), eyeM, [s * 0.04, 0.985, 0.2], [0, 0, 0], 'eye');
  const { geo, wrist, tips } = membrane();
  const wings: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const w = pv(shape, 'wing', [s * 0.08, 0.93, 0.02]);
    w.userData.side = s;
    const h = pv(w, 'wingFlip', [0, 0, 0]);
    h.scale.x = s;
    mk(h, geo, cm('cave_bat', 'wing'), [0, 0, 0], [0, 0, 0], 'membrane');
    mk(
      h,
      tube([[0, 0, 0.09], [0.15, 0.1, 0.07], wrist], taper(0.022, 0.014), 6, 5),
      bone,
      [0, 0, 0],
      [0, 0, 0],
      'arm',
    );
    for (const t of tips)
      mk(
        h,
        tube(
          [wrist, [(wrist[0] + t[0]) / 2, (wrist[1] + t[1]) / 2 + 0.02, (wrist[2] + t[2]) / 2], t],
          taper(0.012, 0.003),
          4,
          6,
        ),
        bone,
        [0, 0, 0],
        [0, 0, 0],
        'finger',
      );
    mk(
      h,
      tube([wrist, [wrist[0] + 0.03, wrist[1] + 0.04, wrist[2] + 0.07]], taper(0.01, 0.002), 4, 2),
      fang,
      [0, 0, 0],
      [0, 0, 0],
      'claw',
    );
    wings.push(w);
  }
  return finish(group, body, { wings, height: 1.2, plan: 'bird' });
}
