import * as THREE from 'three';

export type V3 = [number, number, number];

/** Global detail factor: keeps every creature inside its 300-2500 triangle budget. */
export const DETAIL = 0.7;
const seg = (n: number, min: number) => Math.max(min, Math.round(n * DETAIL));

/** Smooth ellipsoid with sphere UVs (u around, v pole to pole, v=1 on top). Optional per-vertex shaping. */
export function ellipsoid(
  rx: number,
  ry: number,
  rz: number,
  w = 14,
  h = 10,
  deform?: (v: THREE.Vector3) => void,
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg(w, 6), seg(h, 4));
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (!deform) {
      const l = Math.hypot(v.x / rx, v.y / ry, v.z / rz) || 1;
      n.setXYZ(i, v.x / rx / l, v.y / ry / l, v.z / rz / l);
    }
    v.set(v.x * rx, v.y * ry, v.z * rz);
    deform?.(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  if (deform) g.computeVertexNormals();
  return g;
}

/** Radius profiles along t in 0..1. */
export const taper = (a: number, b: number) => (t: number) => a + (b - a) * t;
/** Rounded ends: full radius in the middle, shrinking to ~0 at both tips. */
export const capped =
  (r: (t: number) => number, cap = 0.12) =>
  (t: number) => {
    const e = Math.min(t, 1 - t) / cap;
    return r(t) * (e >= 1 ? 1 : Math.sqrt(Math.max(0.02, 1 - (1 - e) * (1 - e))));
  };
/** Long bone: knobbed ends. */
export const knobbed = (r: number) => (t: number) =>
  r * (1 + 0.9 * Math.max(0, 1 - Math.min(t, 1 - t) / 0.14) ** 2);

/** Swept tube along a Catmull-Rom path. `flat` squashes the binormal axis (ribbons, ears, blades). */
export function tube(
  pts: V3[],
  radius: (t: number) => number,
  radialIn = 8,
  ringsIn = 10,
  flat = 1,
): THREE.BufferGeometry {
  const radial = seg(radialIn, 4);
  const rings = Math.max(2, seg(ringsIn, 2));
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  );
  const fr = curve.computeFrenetFrames(rings, false);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    curve.getPointAt(t, P);
    const r = radius(t);
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 2;
      N.copy(fr.normals[j]!)
        .multiplyScalar(Math.cos(a))
        .addScaledVector(fr.binormals[j]!, Math.sin(a) * flat);
      pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r);
      N.normalize();
      nor.push(N.x, N.y, N.z);
      uv.push(i / radial, t);
    }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < radial; i++) {
      const a = j * (radial + 1) + i;
      const b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Add a mesh to `parent`. */
export function mk(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: V3 = [0, 0, 0],
  rot: V3 = [0, 0, 0],
  name = 'part',
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(...pos);
  m.rotation.set(...rot);
  parent.add(m);
  return m;
}

export function pv(parent: THREE.Object3D, name: string, pos: V3): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  parent.add(g);
  return g;
}

/** Triangle count and bbox of every mesh under a root: the "geometry signature" tests compare. */
export function signature(root: THREE.Object3D): { tris: number; size: string } {
  let tris = 0;
  const box = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry;
    tris += (g.index ? g.index.count : g.attributes.position!.count) / 3;
    g.computeBoundingBox();
    box.union(g.boundingBox!.clone().applyMatrix4(m.matrixWorld));
  });
  const s = box.getSize(new THREE.Vector3());
  return { tris, size: [s.x, s.y, s.z].map((x) => x.toFixed(2)).join('x') };
}
