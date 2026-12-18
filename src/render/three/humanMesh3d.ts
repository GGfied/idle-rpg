import * as THREE from 'three';
import { boneIndex } from './humanSkeleton3d';

/** Colour regions of the realistic body. Each vertex stores two region ids + a blend, so gear can recolour a region. */
export const REGIONS = [
  'skin',
  'top',
  'sleeve',
  'belt',
  'pants',
  'boots',
  'apron',
  'shirt',
  'hand',
  'hem',
  'trim',
  'metal',
  'sole',
  'vest',
  'scarf',
] as const;
export type Region = (typeof REGIONS)[number];
export const R = Object.fromEntries(REGIONS.map((r, i) => [r, i])) as Record<Region, number>;
export type Palette = Record<Region, number>;

/** [y, rx, rz, cx, cz] ring key, ascending y. rx = 0 closes the tube. */
export type Key = [number, number, number, number?, number?];
export type Weights = { idx: number[]; w: number[] };
export type WeightFn = (y: number, x: number) => Weights;
export type RegionFn = (y: number, nz: number, dx: number) => [number, number, number];
/** Ambient-occlusion factor from height, x, and the (approximate) outward normal. */
export type AoFn = (y: number, x: number, nx: number, nz: number, ny: number) => number;

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const blend = (a: Region, b: Region, t = 0): [number, number, number] => [R[a], R[b], t];

/** Catmull-Rom through `keys` with `sub` samples per span (all fields interpolated). */
export function smoothKeys(keys: Key[], sub: number): number[][] {
  const k = keys.map((r) => [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0]);
  const out: number[][] = [];
  const at = (i: number) => k[Math.min(k.length - 1, Math.max(0, i))]!;
  for (let i = 0; i < k.length - 1; i++) {
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      const p0 = at(i - 1);
      const p1 = at(i);
      const p2 = at(i + 1);
      const p3 = at(i + 2);
      out.push(
        p1.map((_, f) => {
          const v =
            0.5 *
            (2 * p1[f]! +
              (-p0[f]! + p2[f]!) * t +
              (2 * p0[f]! - 5 * p1[f]! + 4 * p2[f]! - p3[f]!) * t * t +
              (-p0[f]! + 3 * p1[f]! - 3 * p2[f]! + p3[f]!) * t * t * t);
          return f === 1 || f === 2 ? Math.max(0, v) : v;
        }),
      );
    }
  }
  out.push(k[k.length - 1]!);
  return out;
}

/** Linear [rx, rz] of ascending-y `keys` at height y (clamped). */
export function radiusAt(keys: Key[], y: number): [number, number] {
  if (y <= keys[0]![0]) return [keys[0]![1], keys[0]![2]];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (y <= b[0]) {
      const t = (y - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
  }
  const l = keys[keys.length - 1]!;
  return [l[1], l[2]];
}

/** Weights for a chain of bones top-to-bottom (descending y) joined at `joints` with half-widths `h`. */
export function chain(bones: string[], joints: number[], h: number[]): WeightFn {
  const ids = bones.map(boneIndex);
  return (y) => {
    const t = [1, ...joints.map((j, i) => smooth(j + h[i]!, j - h[i]!, y)), 0];
    const w = ids.map((_, i) => t[i]! * (1 - t[i + 1]!));
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    return { idx: ids, w: w.map((v) => v / sum) };
  };
}
export const single =
  (bone: string): WeightFn =>
  () => ({ idx: [boneIndex(bone)], w: [1] });

/** Accumulates skinned geometry from tubes, open arcs (panels) and ellipsoids. */
export class Builder {
  pos: number[] = [];
  idx: number[] = [];
  skinIndex: number[] = [];
  skinWeight: number[] = [];
  regA: number[] = [];
  regB: number[] = [];
  regT: number[] = [];
  ao: number[] = [];

  private vertex(
    p: [number, number, number],
    wf: WeightFn,
    reg: [number, number, number],
    ao: number,
  ): void {
    this.pos.push(...p);
    const wt = wf(p[1], p[0]);
    // Keep the 4 strongest influences (a blend never overlaps more than two chain bones).
    const four = wt.idx
      .map((bi, i) => [bi, wt.w[i]!] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const sum = four.reduce((a, f) => a + f[1], 0) || 1;
    while (four.length < 4) four.push([0, 0]);
    for (const [i, w] of four) {
      this.skinIndex.push(i);
      this.skinWeight.push(w / sum);
    }
    this.regA.push(reg[0]);
    this.regB.push(reg[1]);
    this.regT.push(reg[2]);
    this.ao.push(ao);
  }

  /** Elliptical tube through `rings`; `arc` = [phi0, phi1] makes an open front panel (phi 0 = +z). */
  tube(
    rings: number[][],
    segs: number,
    wf: WeightFn,
    region: RegionFn,
    ao?: AoFn,
    arc?: [number, number],
  ): void {
    if (rings[0]![0]! > rings[rings.length - 1]![0]!) rings = [...rings].reverse();
    const base = this.pos.length / 3;
    const n = arc ? segs + 1 : segs;
    for (const [y, rx, rz, cx, cz] of rings as [number, number, number, number, number][]) {
      for (let k = 0; k < n; k++) {
        const phi = arc ? arc[0] + (k / segs) * (arc[1] - arc[0]) : (k / segs) * Math.PI * 2;
        const nx = Math.sin(phi);
        const nz = Math.cos(phi);
        const x = cx + rx * nx;
        // ellipse normal direction
        const ex = nx / Math.max(rx, 1e-4);
        const ez = nz / Math.max(rz, 1e-4);
        const el = Math.hypot(ex, ez) || 1;
        this.vertex(
          [x, y, cz + rz * nz],
          wf,
          region(y, nz, rx * nx),
          ao ? ao(y, x, ex / el, ez / el, 0) : 1,
        );
      }
    }
    const wrap = !arc;
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < (wrap ? segs : segs); k++) {
        const a = base + i * n + k;
        const b = base + i * n + ((k + 1) % n);
        const c = a + n;
        const d = b + n;
        this.idx.push(a, b, c, b, d, c);
      }
  }

  /** Rotated ellipsoid (hands, feet, buckles, hair-free details). */
  ell(
    c: [number, number, number],
    r: [number, number, number],
    rot: [number, number, number],
    wf: WeightFn,
    region: Region | [number, number, number],
    ao?: AoFn,
    seg: [number, number] = [8, 6],
  ): void {
    const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...c),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(...r),
    );
    const base = this.pos.length / 3;
    const p = g.getAttribute('position');
    const v = new THREE.Vector3();
    const reg = typeof region === 'string' ? blend(region, region) : region;
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i));
      const nrm = v
        .clone()
        .applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
      v.applyMatrix4(m);
      this.vertex([v.x, v.y, v.z], wf, reg, ao ? ao(v.y, v.x, nrm.x, nrm.z, nrm.y) : 1);
    }
    const gi = g.getIndex()!;
    for (let i = 0; i < gi.count; i++) this.idx.push(gi.getX(i) + base);
    g.dispose();
  }

  /** Round strap along a polyline (4-sided). */
  strap(path: [number, number, number][], w: number, wf: WeightFn, region: Region): void {
    const base = this.pos.length / 3;
    const reg = blend(region, region);
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)]!;
      const b = path[Math.min(path.length - 1, i + 1)]!;
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const s = new THREE.Vector3().crossVectors(dir, up).normalize();
      const t = new THREE.Vector3().crossVectors(dir, s).normalize();
      const p = path[i]!;
      for (const [u, v] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const)
        this.vertex(
          [
            p[0] + (s.x * u + t.x * v) * w,
            p[1] + (s.y * u + t.y * v) * w * 0.5,
            p[2] + (s.z * u + t.z * v) * w * 0.5,
          ],
          wf,
          reg,
          1,
        );
    }
    for (let i = 0; i < path.length - 1; i++)
      for (let k = 0; k < 4; k++) {
        const a = base + i * 4 + k;
        const b = base + i * 4 + ((k + 1) % 4);
        this.idx.push(a, a + 4, b, b, a + 4, b + 4);
      }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinIndex, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeight, 4));
    g.setAttribute('regA', new THREE.Float32BufferAttribute(this.regA, 1));
    g.setAttribute('regB', new THREE.Float32BufferAttribute(this.regB, 1));
    g.setAttribute('regT', new THREE.Float32BufferAttribute(this.regT, 1));
    g.setAttribute('ao', new THREE.Float32BufferAttribute(this.ao, 1));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(this.pos.length), 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}
