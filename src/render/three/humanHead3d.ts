import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HairStyle } from '@render/figureArt';

/** Head geometry for the realistic style, in figure space (head centre y = HEAD_CY, bottom at the chin ~1.55). */
export const HEAD_CY = 1.675;
export const HEAD_BONE_Y = 1.56;
const RX = 0.085;
const RY = 0.13;
const RZ = 0.105;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gauss = (v: number): number => Math.exp(-v * v);

export interface HeadColors {
  skin: number;
  hair: number;
  beard?: number;
  bandana?: number;
}

/** Face relief shared by the skull vertices and the eye/mouth details: nose, brow, chin, eye sockets. */
function relief(x: number, dy: number): number {
  let z = 0.03 * gauss(x / 0.014) * gauss((dy + 0.012) / 0.034) * smooth(-0.04, 0.0, dy + 0.03);
  z += 0.016 * gauss((dy - 0.036) / 0.013) * smooth(0.078, 0.03, Math.abs(x));
  z += 0.012 * gauss((dy + 0.1) / 0.02) * gauss(x / 0.026);
  z -= 0.01 * gauss((Math.abs(x) - 0.031) / 0.014) * gauss((dy - 0.014) / 0.01);
  // cheekbones, and a hollow under them
  z += 0.011 * gauss((Math.abs(x) - 0.05) / 0.016) * gauss((dy + 0.01) / 0.02);
  z -= 0.006 * gauss((Math.abs(x) - 0.052) / 0.016) * gauss((dy + 0.055) / 0.02);
  return z;
}
/** Front surface z of the skull at (x, dy from head centre). */
function frontZ(x: number, dy: number): number {
  const jaw = smooth(0.1, -0.95, dy / RY);
  const ex = RX * (1 - 0.3 * jaw);
  const inside = 1 - (x / ex) ** 2 - (dy / RY) ** 2;
  return RZ * (1 - 0.08 * jaw) * Math.sqrt(Math.max(0, inside)) + 0.01 * jaw * jaw + relief(x, dy);
}

/** Skull ellipsoid with a rounded jaw, nose ridge, brow ridge, chin and eye sockets; beard as vertex colour. */
function skull(c: HeadColors): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 28, 20);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const skin = new THREE.Color(c.skin);
  const beard = c.beard === undefined ? null : new THREE.Color(c.beard);
  const out = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i);
    const uy = p.getY(i);
    const uz = p.getZ(i);
    const jaw = smooth(0.1, -0.95, uy);
    const x = ux * RX * (1 - 0.3 * jaw);
    const y = uy * RY;
    let z = uz * RZ * (1 - 0.08 * jaw);
    const front = smooth(0.15, 0.6, uz);
    if (uz > 0) z += 0.01 * jaw * jaw;
    z += front * relief(x, y);
    p.setXYZ(i, x, y + HEAD_CY, z);
    out.copy(skin);
    if (beard && front > 0.3 && y < -0.04 && y > -0.125 && Math.abs(x) < 0.065) {
      const edge = smooth(-0.04, -0.055, y) * smooth(0.065, 0.05, Math.abs(x));
      if (!(y > -0.078 && y < -0.062 && Math.abs(x) < 0.022)) out.lerp(beard, edge);
    }
    // Ambient occlusion: dark under the jaw, soft under the brow, slightly lighter cheeks / forehead.
    let ao = 1 - 0.32 * smooth(-0.55, -0.95, uy);
    if (front > 0.4 && Math.abs(x) > 0.015 && Math.abs(x) < 0.048 && y > 0.012 && y < 0.036)
      ao *= 0.86;
    out.multiplyScalar(ao);
    col[i * 3] = out.r;
    col[i * 3 + 1] = out.g;
    col[i * 3 + 2] = out.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function blob(
  rx: number,
  ry: number,
  rz: number,
  at: [number, number, number],
  color: number,
  rotZ = 0,
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 8, 6);
  g.scale(rx, ry, rz);
  if (rotZ) g.rotateZ(rotZ);
  g.translate(...at);
  g.setAttribute(
    'color',
    new THREE.BufferAttribute(colorArray(g.getAttribute('position').count, color), 3),
  );
  return g;
}
function colorArray(n: number, hex: number): Float32Array {
  const c = new THREE.Color(hex);
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  return a;
}

/** Eyes (white + iris), brows, mouth and ears, sitting on the skull surface. */
function faceDetails(c: HeadColors): THREE.BufferGeometry[] {
  const list: THREE.BufferGeometry[] = [];
  for (const s of [1, -1]) {
    const ex = s * 0.031;
    const ey = 0.016;
    const z = frontZ(ex, ey);
    list.push(blob(0.0105, 0.0065, 0.006, [ex, HEAD_CY + ey, z - 0.0005], 0xe6dccb));
    list.push(blob(0.0056, 0.0056, 0.0062, [ex, HEAD_CY + ey, z + 0.0012], 0x2a1c14));
    const by = 0.037;
    list.push(
      blob(
        0.016,
        0.0038,
        0.006,
        [s * 0.034, HEAD_CY + by, frontZ(s * 0.034, by) - 0.001],
        c.hair,
        s * 0.12,
      ),
    );
    const ear = new THREE.Color(c.skin).multiplyScalar(0.9).getHex();
    list.push(blob(0.01, 0.03, 0.02, [s * RX * 0.99, HEAD_CY - 0.008, -0.004], ear, s * 0.15));
  }
  const skin = new THREE.Color(c.skin).multiplyScalar(0.55).getHex();
  list.push(blob(0.019, 0.0034, 0.005, [0, HEAD_CY - 0.07, frontZ(0, -0.07) - 0.0005], skin));
  if (c.beard !== undefined) {
    const dark = new THREE.Color(c.beard).multiplyScalar(0.85).getHex();
    list.push(blob(0.064, 0.056, 0.055, [0, HEAD_CY - 0.086, 0.046], c.beard));
    list.push(blob(0.03, 0.013, 0.017, [0, HEAD_CY - 0.058, frontZ(0, -0.058) + 0.003], dark));
    for (const s of [1, -1])
      list.push(blob(0.014, 0.045, 0.045, [s * 0.063, HEAD_CY - 0.05, 0.012], c.beard));
  }
  return list;
}

/** Polar angle where the shell meets the cut plane y = 0.85 z - 0.02 (front hairline high, nape + ears covered). */
function rimTheta(cosPhi: number): number {
  let lo = 0;
  let hi = Math.PI;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    const f = RY * Math.cos(m) - 0.85 * RZ * Math.sin(m) * cosPhi + 0.02;
    if (f > 0) lo = m;
    else hi = m;
  }
  return lo;
}

/** Hair shell: rings from the crown down to a tilted rim (hairline over the brow, nape at the back). */
function hairShell(style: HairStyle, color: number): THREE.BufferGeometry[] {
  const nTheta = 8;
  const nPhi = 28;
  const pos: number[] = [];
  const idx: number[] = [];
  const k = 1.13;
  for (let i = 0; i <= nTheta; i++)
    for (let j = 0; j < nPhi; j++) {
      const phi = (j / nPhi) * Math.PI * 2;
      const rim = rimTheta(Math.cos(phi));
      const th = (i / nTheta) * rim;
      pos.push(
        RX * k * Math.sin(th) * Math.sin(phi),
        HEAD_CY + 0.004 + RY * 1.1 * Math.cos(th),
        -0.004 + RZ * k * Math.sin(th) * Math.cos(phi),
      );
    }
  for (let i = 0; i < nTheta; i++)
    for (let j = 0; j < nPhi; j++) {
      const a = i * nPhi + j;
      const b = i * nPhi + ((j + 1) % nPhi);
      idx.push(a, a + nPhi, b, b, a + nPhi, b + nPhi);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Lighter crown, darker toward the rim so the volume reads.
  const col = colorArray(pos.length / 3, color);
  for (let i = 0; i <= nTheta; i++)
    for (let j = 0; j < nPhi; j++) {
      const k2 = 0.7 + 0.45 * (1 - i / nTheta) ** 1.5;
      const o = (i * nPhi + j) * 3;
      col[o] = col[o]! * k2;
      col[o + 1] = col[o + 1]! * k2;
      col[o + 2] = col[o + 2]! * k2;
    }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dark = new THREE.Color(color).multiplyScalar(0.8).getHex();
  const out = [g];
  // Volume: crown tuft, temples, nape.
  out.push(blob(0.07, 0.05, 0.085, [0, HEAD_CY + 0.1, -0.005], color));
  for (const s of [1, -1])
    out.push(blob(0.02, 0.05, 0.065, [s * 0.075, HEAD_CY + 0.035, -0.012], dark));
  out.push(blob(0.07, 0.06, 0.04, [0, HEAD_CY - 0.015, -0.085], dark));
  if (style === 'long') out.push(blob(0.09, 0.19, 0.06, [0, HEAD_CY - 0.1, -0.068], color));
  return out;
}

/** Headband across the brow tilted down at the front, with a knot and two tails at the back. */
function bandana(color: number): THREE.BufferGeometry[] {
  const n = 24;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r < 2; r++)
    for (let j = 0; j < n; j++) {
      const phi = (j / n) * Math.PI * 2;
      const front = Math.cos(phi);
      const y = HEAD_CY + 0.055 + 0.018 * (r - 0.5) * 2 - 0.02 * front;
      const u = (y - HEAD_CY) / (RY * 1.1);
      const e = Math.sqrt(Math.max(0.02, 1 - u * u));
      pos.push(Math.sin(phi) * RX * 1.22 * e, y, -0.004 + Math.cos(phi) * RZ * 1.2 * e);
    }
  for (let j = 0; j < n; j++) {
    const a = j;
    const b = (j + 1) % n;
    idx.push(a, a + n, b, b, a + n, b + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(colorArray(pos.length / 3, color), 3));
  const dark = new THREE.Color(color).multiplyScalar(0.8).getHex();
  return [
    g,
    blob(0.02, 0.02, 0.02, [0, HEAD_CY + 0.04, -RZ * 1.2], dark),
    blob(0.012, 0.04, 0.008, [0.016, HEAD_CY + 0.0, -RZ * 1.22], color, 0.2),
    blob(0.012, 0.04, 0.008, [-0.016, HEAD_CY - 0.005, -RZ * 1.22], color, -0.2),
  ];
}

/** One geometry (vertex coloured, figure space) for skull + face details + ears + hair. */
export function buildHeadGeometry(c: HeadColors, style: HairStyle): THREE.BufferGeometry {
  const parts = [skull(c), ...faceDetails(c)];
  if (style !== 'bald') parts.push(...hairShell(style, c.hair));
  if (c.bandana !== undefined) parts.push(...bandana(c.bandana));
  return mergeGeoms(parts);
}

function mergeGeoms(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  for (const g of list) if (!g.getAttribute('normal')) g.computeVertexNormals();
  let nv = 0;
  for (const g of list) nv += g.getAttribute('position').count;
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const col = new Float32Array(nv * 3);
  const idx: number[] = [];
  let off = 0;
  for (const g of list) {
    const p = g.getAttribute('position');
    pos.set(p.array as Float32Array, off * 3);
    nor.set(g.getAttribute('normal').array as Float32Array, off * 3);
    col.set(g.getAttribute('color').array as Float32Array, off * 3);
    const gi = g.getIndex()!;
    for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + off);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}
