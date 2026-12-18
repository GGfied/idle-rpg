import * as THREE from 'three';

/** Procedural creature textures: pure RGBA painters on DataTextures (no canvas, so tests run in node). */
type RGB = [number, number, number];
const unpack = (c: number): RGB => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const lum = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
const sm = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const hash = (x: number, y: number, s: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Value noise, periodic in (px, py) lattice cells so u wraps without a seam. */
function vn(x: number, y: number, px: number, py: number, s = 1): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const g = (i: number, j: number) => hash(((i % px) + px) % px, ((j % py) + py) % py, s);
  const a = sm(0, 1, fx);
  const b = sm(0, 1, fy);
  return (
    (g(x0, y0) * (1 - a) + g(x0 + 1, y0) * a) * (1 - b) +
    (g(x0, y0 + 1) * (1 - a) + g(x0 + 1, y0 + 1) * a) * b
  );
}

type Fn = (u: number, v: number) => RGB;
export const TEX_SIZE = 128;

function paint(size: number, fn: Fn): THREE.DataTexture {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const c = fn((x + 0.5) / size, (y + 0.5) / size);
      const o = (y * size + x) * 4;
      d[o] = Math.max(0, Math.min(255, c[0]));
      d[o + 1] = Math.max(0, Math.min(255, c[1]));
      d[o + 2] = Math.max(0, Math.min(255, c[2]));
      d[o + 3] = 255;
    }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export interface FurSpec {
  base: number;
  dark: number;
  belly: number;
  /** 0..1 strand contrast. */
  strand?: number;
  /** Dark dorsal stripe / bristle contrast. */
  stripe?: number;
}
/** Fur: strand noise along v, darker back (v high), lighter belly (v low). */
export function furTex(s: FurSpec): THREE.DataTexture {
  const base = unpack(s.base);
  const dark = unpack(s.dark);
  const belly = unpack(s.belly);
  const st = s.strand ?? 0.5;
  return paint(TEX_SIZE * 2, (u, v) => {
    const strand = vn(u * 110, v * 14, 110, 14, 3) * 0.6 + vn(u * 220, v * 40, 220, 40, 4) * 0.4;
    const patch = vn(u * 6, v * 4, 6, 4, 5);
    let c = mix(belly, mix(base, dark, sm(0.45, 0.95, v) * 0.9 + patch * 0.25), sm(0.18, 0.5, v));
    if (s.stripe) c = lum(c, 1 - s.stripe * sm(0.55, 0.75, v) * (0.5 + 0.5 * Math.sin(u * 60)));
    return lum(c, 1 - st * 0.45 + st * 0.7 * strand);
  });
}

/** Short-haired hide with large dark patches (cow). */
export function hideTex(base: number, patch: number): THREE.DataTexture {
  const b = unpack(base);
  const p = unpack(patch);
  return paint(TEX_SIZE * 2, (u, v) => {
    const n = vn(u * 5, v * 3, 5, 3, 7) * 0.7 + vn(u * 10, v * 6, 10, 6, 8) * 0.3;
    const m = sm(0.5, 0.56, n);
    const hair = vn(u * 140, v * 60, 140, 60, 9);
    const shade = 0.88 + 0.18 * hair - 0.12 * sm(0.5, 0.15, v);
    return lum(mix(b, p, m), shade);
  });
}

/** Layered scallop feathers. */
export function featherTex(base: number, edge: number): THREE.DataTexture {
  const b = unpack(base);
  const e = unpack(edge);
  const rows = 12;
  const cols = 14;
  return paint(TEX_SIZE * 2, (u, v) => {
    const r = Math.floor(v * rows);
    const x = u * cols + (r % 2) * 0.5;
    const fx = x - Math.floor(x) - 0.5;
    const fy = v * rows - r;
    const d = Math.hypot(fx * 1.1, (fy - 0.62) * 0.9);
    const id = hash(Math.floor(x), r, 11);
    const body = lum(b, 0.9 + 0.12 * id);
    const rim = sm(0.36, 0.5, d);
    const shaft = 1 - 0.1 * sm(0.04, 0.0, Math.abs(fx));
    return lum(mix(body, e, rim * 0.8), (1 - 0.18 * sm(0.5, 0.0, fy)) * shaft);
  });
}

/** Glossy chitin: dark plates, banding, fine hairs, an optional red mark near v=0.55. */
export function chitinTex(base: number, band: number, mark?: number): THREE.DataTexture {
  const b = unpack(base);
  const bd = unpack(band);
  const mk = mark === undefined ? null : unpack(mark);
  return paint(TEX_SIZE * 2, (u, v) => {
    const plate = vn(u * 12, v * 12, 12, 12, 13);
    const ring = 0.5 + 0.5 * Math.sin(v * 60 + plate * 3);
    let c = mix(b, bd, ring * 0.55 + plate * 0.25);
    const hair = hash(Math.floor(u * 180), Math.floor(v * 36), 14) > 0.93;
    if (hair) c = mix(c, [150, 120, 90], 0.55);
    if (mk) c = mix(c, mk, sm(0.76, 0.86, v) * (0.55 + 0.45 * Math.cos(u * Math.PI * 4)));
    const gloss = sm(0.82, 1.0, Math.sin(u * 6.28 + 1) * 0.5 + 0.5) * 0.35;
    return [c[0] + 255 * gloss * 0.4, c[1] + 255 * gloss * 0.4, c[2] + 255 * gloss * 0.4];
  });
}

/** Bone: off-white, yellowed, with cracks and dirt in the low end. */
export function boneTex(base = 0xe2dac2): THREE.DataTexture {
  const b = unpack(base);
  return paint(TEX_SIZE, (u, v) => {
    const m = vn(u * 5, v * 5, 5, 5, 21);
    let c = mix(b, [168, 142, 98], m * 0.45);
    const cr = Math.abs(vn(u * 9, v * 14, 9, 14, 22) - 0.5);
    c = lum(c, 1 - 0.55 * sm(0.04, 0.0, cr));
    c = lum(c, 0.92 + 0.1 * vn(u * 60, v * 60, 60, 60, 23));
    return mix(c, [90, 70, 50], sm(0.3, 0.0, v) * 0.35 * m);
  });
}

/** Woven cloth. */
export function clothTex(color: number, weave = 36): THREE.DataTexture {
  const b = unpack(color);
  return paint(TEX_SIZE, (u, v) => {
    const w = 0.5 + 0.25 * Math.sin(u * weave * 6.28) * Math.sin(v * weave * 6.28);
    const n = vn(u * 8, v * 8, 8, 8, 31);
    return lum(b, 0.7 + 0.35 * w + 0.15 * n);
  });
}

/** Leather: grain, scuffs, darker edges. */
export function leatherTex(color: number): THREE.DataTexture {
  const b = unpack(color);
  return paint(TEX_SIZE, (u, v) => {
    const g = vn(u * 48, v * 48, 48, 48, 41);
    const s = vn(u * 6, v * 4, 6, 4, 42);
    return lum(b, 0.72 + 0.3 * g + 0.25 * sm(0.6, 0.9, s) - 0.12 * sm(0.6, 0.0, s));
  });
}

/** Mottled skin with darker blotches and warts. */
export function skinTex(base: number, dark: number, warts = 0.02): THREE.DataTexture {
  const b = unpack(base);
  const d = unpack(dark);
  return paint(TEX_SIZE, (u, v) => {
    const m = vn(u * 6, v * 6, 6, 6, 51) * 0.6 + vn(u * 14, v * 14, 14, 14, 52) * 0.4;
    let c = mix(b, d, sm(0.35, 0.75, m));
    c = lum(c, 0.9 + 0.2 * vn(u * 70, v * 70, 70, 70, 53));
    if (hash(Math.floor(u * 40), Math.floor(v * 40), 54) < warts) c = lum(c, 0.7);
    return c;
  });
}

/** Leathery bat membrane: dark violet with radiating veins (u = span, v = chord). */
export function membraneTex(base: number, vein: number): THREE.DataTexture {
  const b = unpack(base);
  const vc = unpack(vein);
  return paint(TEX_SIZE, (u, v) => {
    const l = sm(0.07, 0.0, Math.abs(((u * 4 + v * 2) % 1) - 0.5) - 0.42);
    const n = vn(u * 20, v * 20, 20, 20, 61);
    return mix(lum(b, 0.8 + 0.4 * n), vc, l * 0.7);
  });
}
