import * as THREE from 'three';
import { ellipsoid, mk, pv, type V3 } from './creatureGeo3d';

type Mat = THREE.Material;

/** Flat blade from a 2D outline (x width, y length), extruded and bevelled, lying along +z. */
export function blade(pts: [number, number][], thick: number): THREE.BufferGeometry {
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
export function weaponAt(arm: THREE.Object3D, hand: V3): THREE.Group {
  return pv(arm, 'weapon', hand);
}

export function pointedEar(
  p: THREE.Object3D,
  side: number,
  at: V3,
  len: number,
  m: Mat,
  rot: V3,
): void {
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
