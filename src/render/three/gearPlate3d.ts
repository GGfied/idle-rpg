import * as THREE from 'three';
import { part, type V3 } from './figure3d';
import { clearDisposableMap, onSharedReset, trackShared } from './sharedResources3d';

/**
 * Metal armour pieces for the realistic rig: shaded geometries (lighter top, darker bottom as a vertex-colour
 * gradient, a cheap sheen on Lambert materials) + per-colour vertex-colour materials. Colours are the tier colours;
 * `trim` / `rim` are darker / lighter variants so plate lines and edges read on every tier.
 */
function shade(geo: THREE.BufferGeometry, lo = 0.5, hi = 1.15): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - min.y) / Math.max(1e-6, max.y - min.y);
    const f = lo + (hi - lo) * t;
    col.set([f, f, f], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return trackShared(geo);
}

export const S_BALL = shade(new THREE.SphereGeometry(0.5, 14, 10));
export const S_BOX = shade(new THREE.BoxGeometry(1, 1, 1));
export const S_DOME = shade(
  new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.38),
  0.75,
  1.15,
);
export const S_TUBE = shade(new THREE.CylinderGeometry(0.5, 0.5, 1, 14));
/** Flared collar: narrow at the top, wide at the bottom. */
export const S_FLARE = shade(new THREE.CylinderGeometry(0.42, 0.55, 1, 14));

function kiteShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0.2);
  s.lineTo(0.14, 0.2);
  s.lineTo(0.14, 0.04);
  s.quadraticCurveTo(0.12, -0.14, 0, -0.26);
  s.quadraticCurveTo(-0.12, -0.14, -0.14, 0.04);
  s.closePath();
  return s;
}
/** Kite shield plate in the XY plane, extruded along +z (bevelled edge). */
export const S_KITE = shade(
  new THREE.ExtrudeGeometry(kiteShape(), {
    depth: 0.02,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 1,
    curveSegments: 6,
  }),
  0.7,
  1.12,
);

const metals = new Map<number, THREE.MeshLambertMaterial>();
onSharedReset(() => clearDisposableMap(metals));
export function metalMat(color: number): THREE.MeshLambertMaterial {
  let m = metals.get(color);
  if (!m) metals.set(color, (m = new THREE.MeshLambertMaterial({ color, vertexColors: true })));
  return m;
}

const lerpHex = (a: number, b: number, t: number): number =>
  new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
/** Darker plate-line colour for a metal. */
export const trimOf = (c: number): number => lerpHex(c, 0x10141a, 0.6);
/** Lighter edge-highlight colour for a metal. */
export const rimOf = (c: number): number => lerpHex(c, 0xffffff, 0.22);

/** A shaded metal mesh (name 'gear'). */
export function plate(
  g: THREE.Object3D,
  geo: THREE.BufferGeometry,
  color: number,
  size: V3,
  pos: V3,
): THREE.Mesh {
  const m = part(g, 'gear', geo, color, size, pos);
  m.material = metalMat(color);
  return m;
}

/** Full helm: head-hugging skull, brow ridge, visor slit + breathing holes, cheek / neck guard flare, crest. */
export function buildFullHelm(g: THREE.Object3D, c: number): void {
  const trim = trimOf(c);
  const rim = rimOf(c);
  plate(g, S_BALL, c, [0.235, 0.31, 0.295], [0, 0.0, 0.0]);
  plate(g, S_FLARE, c, [0.2, 0.09, 0.235], [0, -0.14, -0.005]); // neck guard flare
  for (const x of [-1, 1]) {
    const cheek = plate(g, S_BOX, c, [0.02, 0.13, 0.15], [x * 0.105, -0.06, 0.03]);
    cheek.rotation.z = x * 0.1; // cheek plates
  }
  plate(g, S_BOX, rim, [0.16, 0.025, 0.035], [0, 0.052, 0.108]).rotation.x = 0.35; // brow ridge
  plate(g, S_BOX, trim, [0.125, 0.022, 0.03], [0, 0.028, 0.136]); // visor slit
  plate(g, S_BOX, trim, [0.014, 0.12, 0.016], [0, -0.04, 0.142]); // centre post
  for (const x of [-1, 1])
    for (const y of [-0.025, -0.055, -0.085])
      plate(g, S_BOX, trim, [0.012, 0.012, 0.014], [x * 0.045, y, 0.131]); // breathing holes
  plate(g, S_BOX, rim, [0.02, 0.03, 0.13], [0, 0.132, -0.01]); // crest ridge
}

/** Med helm: dome sitting on the head, rim band, nasal guard, crest. */
export function buildMedHelm(g: THREE.Object3D, c: number): void {
  plate(g, S_DOME, c, [0.225, 0.3, 0.27], [0, -0.012, -0.005]);
  plate(g, S_TUBE, rimOf(c), [0.207, 0.022, 0.252], [0, 0.043, -0.005]); // rim band
  plate(g, S_BOX, trimOf(c), [0.016, 0.075, 0.018], [0, 0.0, 0.122]); // nasal guard
  plate(g, S_BOX, rimOf(c), [0.016, 0.025, 0.1], [0, 0.118, -0.005]);
}

/** Platebody: shaded breast, ridge, plate-line bands, pauldrons added by `buildPauldron`. */
export function buildBreastplate(g: THREE.Object3D, c: number): void {
  const [bw, bh, bd] = [0.375, 0.34, 0.25];
  const cy = 0.04;
  plate(g, S_BALL, c, [bw, bh, bd], [0, cy, 0]);
  const trim = trimOf(c);
  for (const dy of [-0.09, 0.0, 0.085]) {
    const f = Math.sqrt(Math.max(0.05, 1 - (dy / (bh / 2)) ** 2)) * 1.035;
    plate(g, S_BALL, trim, [bw * f, 0.022, bd * f], [0, cy + dy, 0]);
  }
  plate(g, S_BOX, rimOf(c), [0.018, 0.2, 0.02], [0, cy + 0.0, bd * 0.46]); // ridge
  plate(g, S_BALL, rimOf(c), [0.2, 0.04, 0.12], [0, cy + 0.14, 0.07]); // collar plate
}

export function buildPauldron(g: THREE.Object3D, c: number): void {
  plate(g, S_BALL, c, [0.16, 0.11, 0.16], [0, 0.0, 0]);
  plate(g, S_BALL, trimOf(c), [0.15, 0.03, 0.15], [0, -0.035, 0]); // lame seam
  plate(g, S_BALL, c, [0.145, 0.07, 0.145], [0, -0.07, 0]);
  plate(g, S_BALL, rimOf(c), [0.05, 0.03, 0.05], [0, 0.05, 0]); // rivet cap
}

/** Tasset: overlapping plates hanging from the belt over the thigh (mounted on the upper-leg bone). */
export function buildTasset(g: THREE.Object3D, c: number): void {
  plate(g, S_BOX, c, [0.14, 0.09, 0.05], [0, -0.04, 0.085]);
  plate(g, S_BOX, trimOf(c), [0.145, 0.012, 0.052], [0, -0.088, 0.087]);
  plate(g, S_BOX, c, [0.13, 0.09, 0.05], [0, -0.14, 0.09]).rotation.x = 0.06;
}

/** Kite shield facing -x in the group frame: rim, raised field, emblem stripe, boss. */
export function buildKiteShield(g: THREE.Object3D, c: number): void {
  const face = -Math.PI / 2;
  const rim = plate(g, S_KITE, rimOf(c), [1, 1, 1], [0, 0.0, 0]);
  rim.rotation.y = face;
  const field = plate(g, S_KITE, c, [0.8, 0.8, 0.5], [-0.016, 0.0, 0]);
  field.rotation.y = face;
  const stripe = trimOf(c);
  plate(g, S_BOX, stripe, [0.012, 0.3, 0.05], [-0.034, -0.02, 0]); // vertical stripe
  plate(g, S_BOX, stripe, [0.012, 0.05, 0.16], [-0.034, 0.07, 0]); // cross bar
  plate(g, S_BALL, rimOf(c), [0.05, 0.09, 0.09], [-0.036, 0.07, 0]); // boss
}
