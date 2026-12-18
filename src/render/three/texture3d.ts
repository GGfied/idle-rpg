import * as THREE from 'three';
import type { Tex } from './paint3d';
import {
  ambientFragPars,
  ambientFragmentLit,
  ambientFragmentPost,
  ambientVertPars,
  ambientFragment,
  ambientVertex,
  shareAmbientUniforms,
  type AmbientKind,
} from './ambient3d';
import { GROUND_PAINTERS } from './paintGround3d';
import { OBJECT_PAINTERS } from './paintObjects3d';
import { onSharedReset } from './sharedResources3d';

/**
 * Procedural painted textures for the 3D world, generated lazily at first use (no external assets),
 * cached, mipmapped and sRGB. Two atlases: `ground` (terrain kinds) and `object` (bark, leaves, rock,
 * walls, roofs, door). Every cell tiles seamlessly and has a wrapped gutter so bilinear/mip sampling at
 * the repeat boundary shows no seam; a small shader patch (atlasMaterial) wraps UVs inside a cell.
 */
export type AtlasId = 'ground' | 'object';
export type TexQuality = 'desktop' | 'touch';

export const ATLAS_CELLS: Record<AtlasId, readonly string[]> = {
  ground: ['grass', 'flowers', 'path', 'sand', 'water', 'wall', 'floor', 'bridge'],
  object: [
    'bark',
    'leaf',
    'rock',
    'mottle',
    'plaster',
    'stone',
    'wallplank',
    'door',
    'slate',
    'thatch',
    'tile',
    'wood',
  ],
};
const COLS = 4;
/** Cell edge in pixels (content plus 2 gutters) per device class. */
export const CELL_PX: Record<TexQuality, number> = { desktop: 256, touch: 128 };
const GUTTER: Record<TexQuality, number> = { desktop: 8, touch: 4 };
/** Linear gain applied to the texel so painted mid-tones keep the palette's brightness. */
const TEX_GAIN = 1.14;

let quality: TexQuality = 'desktop';
export function setTextureQuality(touch: boolean): void {
  quality = touch ? 'touch' : 'desktop';
}
export function textureQuality(): TexQuality {
  return quality;
}

export function cellIndex(atlas: AtlasId, name: string): number {
  const i = ATLAS_CELLS[atlas].indexOf(name);
  return i < 0 ? 0 : i;
}

const cache = new Map<string, THREE.DataTexture>();

interface Pending {
  atlas: AtlasId;
  q: TexQuality;
  tex: THREE.DataTexture;
  next: number;
}
const pending: Pending[] = [];
let scheduled = false;
/** Placeholder texel: near-white so the vertex colours carry the hue until the painted cell arrives. */
const PLACEHOLDER = 235;

function paintCell(p: Pending, ci: number): void {
  const S = CELL_PX[p.q];
  const G = GUTTER[p.q];
  const P = S - 2 * G;
  const name = ATLAS_CELLS[p.atlas][ci]!;
  const painters: Record<string, (n: number, seed: number) => Tex> =
    p.atlas === 'ground' ? GROUND_PAINTERS : OBJECT_PAINTERS;
  const t = painters[name]!(P, 101 + ci * 17);
  const data = p.tex.image.data as Uint8Array;
  const W = p.tex.image.width;
  const ox = (ci % COLS) * S;
  const oy = Math.floor(ci / COLS) * S;
  for (let y = 0; y < S; y++) {
    const sy = (((y - G) % P) + P) % P;
    for (let x = 0; x < S; x++) {
      const sx = (((x - G) % P) + P) % P;
      const si = (sy * P + sx) * 3;
      const di = ((oy + y) * W + ox + x) * 4;
      for (let c = 0; c < 3; c++)
        data[di + c] = Math.max(0, Math.min(255, Math.round(t.d[si + c]! * 255)));
    }
  }
}

function finish(p: Pending): void {
  p.tex.needsUpdate = true;
  const i = pending.indexOf(p);
  if (i >= 0) pending.splice(i, 1);
}

function step(): void {
  scheduled = false;
  const p = pending[0];
  if (!p) return;
  paintCell(p, p.next++);
  if (p.next >= ATLAS_CELLS[p.atlas].length) finish(p);
  schedule();
}

function schedule(): void {
  if (scheduled || pending.length === 0) return;
  scheduled = true;
  const g = globalThis as {
    requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number;
  };
  if (g.requestIdleCallback) g.requestIdleCallback(step, { timeout: 250 });
  else setTimeout(step, 0);
}

/** Paint every remaining cell right now (tests, or a caller that needs the final pixels). */
export function flushBakes(): void {
  for (const p of [...pending]) {
    while (p.next < ATLAS_CELLS[p.atlas].length) paintCell(p, p.next++);
    finish(p);
  }
}

/** Number of atlases still being painted. */
export function pendingBakes(): number {
  return pending.length;
}

function bake(atlas: AtlasId, q: TexQuality): THREE.DataTexture {
  const S = CELL_PX[q];
  const rows = Math.ceil(ATLAS_CELLS[atlas].length / COLS);
  const W = COLS * S;
  const H = rows * S;
  const data = new Uint8Array(W * H * 4).fill(PLACEHOLDER);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = q === 'desktop' ? 4 : 2;
  tex.name = `atlas_${atlas}_${q}`;
  tex.needsUpdate = true;
  pending.push({ atlas, q, tex, next: 0 });
  schedule();
  return tex;
}

/**
 * The atlas texture for the current device class (same object on every call). It is created at once with a
 * near-white placeholder and painted cell by cell in idle time; the same object (so the same materials) is
 * re-uploaded when done.
 */
export function atlasTexture(atlas: AtlasId): THREE.DataTexture {
  const key = `${atlas}:${quality}`;
  let t = cache.get(key);
  if (!t) cache.set(key, (t = bake(atlas, quality)));
  return t;
}

/** Start painting both atlases for a device class early (call at app start, before the 3D scene exists). */
export function prewarmTextures(touch: boolean): void {
  setTextureQuality(touch);
  atlasTexture('ground');
  atlasTexture('object');
}

/** Test hook: forget baked atlases. */
/** Dispose + forget baked atlases and shared atlas materials (also run by disposeSharedResources). */
export function resetTextureCache(): void {
  pending.length = 0;
  scheduled = false;
  for (const t of cache.values()) t.dispose();
  cache.clear();
  for (const m of matCache.values()) m.dispose();
  matCache.clear();
}

const VERT_PARS = `attribute vec2 aUv;
attribute float aCell;
varying vec2 vAUv;
varying float vACell;
#ifdef ATLAS_BLEND
attribute float aCell2;
attribute float aMix;
varying float vACell2;
varying float vAMix;
#endif
`;
const FRAG_PARS = `varying vec2 vAUv;
varying float vACell;
uniform vec4 uAtlas;
#ifdef ATLAS_BLEND
varying float vACell2;
varying float vAMix;
#endif
vec3 atlasTexel(sampler2D tex, float cell, vec2 uv, vec2 gx, vec2 gy) {
  vec2 f = fract(uv);
  float cols = floor(uAtlas.x / uAtlas.z + 0.5);
  float c = floor(cell + 0.5);
  float p = uAtlas.z - 2.0 * uAtlas.w;
  vec2 px = vec2(mod(c, cols), floor(c / cols)) * uAtlas.z + uAtlas.w + vec2(f.x, 1.0 - f.y) * p;
  vec2 g = vec2(p / uAtlas.x, -p / uAtlas.y);
  return textureGrad(tex, px / uAtlas.xy, gx * g, gy * g).rgb;
}
`;
const fragMap = (ambient: string, post = '') => `
  vec3 aTexel = atlasTexel(map, vACell, vAUv, dFdx(vAUv), dFdy(vAUv));
  #ifdef ATLAS_BLEND
  if (vAMix > 0.01) {
    vec3 aTexel2 = atlasTexel(map, vACell2, vAUv, dFdx(vAUv), dFdy(vAUv));
    float aW = smoothstep(0.3, 0.7, vAMix + (dot(aTexel, vec3(0.333)) - 0.8) * 0.9);
    aTexel = mix(aTexel, aTexel2, aW);
  }
  #endif
  ${ambient}
  diffuseColor.rgb *= aTexel * ${TEX_GAIN.toFixed(2)};
  ${post}
`;

/**
 * Patch a Lambert material to sample the atlas per aUv (tile units) + aCell attributes. `blend` adds a second
 * cell (aCell2) mixed in by the per-vertex weight aMix, noise-edged: soft painted terrain transitions.
 */
export function patchAtlas(
  mat: THREE.MeshLambertMaterial,
  atlas: AtlasId,
  blend = false,
  ambient?: AmbientKind,
): void {
  const tex = atlasTexture(atlas);
  mat.map = tex;
  if (blend) mat.defines = { ...mat.defines, ATLAS_BLEND: '' };
  mat.customProgramCacheKey = () => `${blend ? 'atlas3d_blend' : 'atlas3d'}_${ambient ?? 'still'}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAtlas = {
      value: new THREE.Vector4(
        tex.image.width,
        tex.image.height,
        CELL_PX[quality],
        GUTTER[quality],
      ),
    };
    if (ambient) shareAmbientUniforms(shader);
    const vAmb = ambient ? ambientVertex(ambient, cellIndex('object', 'leaf')) : '';
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${VERT_PARS}${ambient ? ambientVertPars(ambient) : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvAUv = aUv;\nvACell = aCell;\n#ifdef ATLAS_BLEND\nvACell2 = aCell2;\nvAMix = aMix;\n#endif\n' +
          vAmb,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${FRAG_PARS}${ambient ? ambientFragPars(ambient) : ''}`,
      )
      .replace(
        '#include <map_fragment>',
        fragMap(
          ambient ? ambientFragment(ambient, cellIndex('ground', 'grass')) : '',
          ambient ? ambientFragmentPost(ambient) : '',
        ),
      )
      .replace(
        '#include <opaque_fragment>',
        `${ambient ? ambientFragmentLit(ambient) : ''}\n#include <opaque_fragment>`,
      );
  };
}

const matCache = new Map<string, THREE.MeshLambertMaterial>();
onSharedReset(resetTextureCache);
/** Shared vertex-coloured atlas material (one per atlas and device class). */
export function sharedAtlasMaterial(
  atlas: AtlasId,
  flatShading: boolean,
): THREE.MeshLambertMaterial {
  const key = `${atlas}:${quality}:${flatShading}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading });
    patchAtlas(m, atlas, false, atlas === 'object' ? 'objects' : undefined);
    matCache.set(key, m);
  }
  return m;
}
