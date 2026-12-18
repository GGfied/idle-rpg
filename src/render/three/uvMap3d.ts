import * as THREE from 'three';

const N = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const C = new THREE.Vector3();
const T = new THREE.Vector3();
const BT = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Face-aligned planar UVs (tile units) for a NON-indexed, already transformed geometry: each triangle projects
 * onto its own plane (horizontal tangent, so textures stay upright on walls and slopes); coplanar neighbours
 * line up.
 */
export function faceUvs(geo: THREE.BufferGeometry, perUnit: number): Float32Array {
  const pos = geo.getAttribute('position');
  const out = new Float32Array(pos.count * 2);
  for (let i = 0; i + 2 < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i);
    B.fromBufferAttribute(pos, i + 1);
    C.fromBufferAttribute(pos, i + 2);
    N.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
    if (Math.abs(N.y) > 0.97) {
      T.set(1, 0, 0);
      BT.set(0, 0, N.y > 0 ? -1 : 1);
    } else {
      T.copy(UP).cross(N).normalize();
      BT.copy(N).cross(T);
    }
    for (let k = 0; k < 3; k++) {
      const p = k === 0 ? A : k === 1 ? B : C;
      const u = p.dot(T) * perUnit;
      const v = p.dot(BT) * perUnit;
      out[(i + k) * 2] = u;
      out[(i + k) * 2 + 1] = v;
    }
  }
  return out;
}
