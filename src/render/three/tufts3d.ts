import * as THREE from 'three';
import { shareAmbientUniforms } from './ambient3d';
import { vnoise } from './paint3d';
import { isShoreTile, type ShoreSource } from './shore3d';
import { hash01 } from './nodes3d';

/** Tufts are drawn within this many tiles of the follow target (one InstancedMesh = one draw call). */
export const TUFT_RADIUS = 11;
/** Candidate tufts per grass tile (before the patchy-density mask): desktop / touch. */
export const TUFTS_PER_TILE = { desktop: 4, touch: 2 } as const;
/** Rebuild once the target moved this many tiles. */
const RECENTER = 2;
const BLADES = 5;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BASE = new THREE.Color().setHex(0x4b7b30);
const TIP = new THREE.Color().setHex(0xa6cf62);

/** A tuft = a few thin tilted blades (triangles), dark at the base and light at the tip. */
function tuftGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const nor: number[] = [];
  for (let i = 0; i < BLADES; i++) {
    const a = (i / BLADES) * Math.PI * 2 + hash01('tuft', i) * 0.8;
    const r = 0.04 + hash01('tuft', i + 9) * 0.06;
    const h = 0.26 + hash01('tuft', i + 17) * 0.16;
    const lean = 0.1 + hash01('tuft', i + 31) * 0.1;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    const tx = -Math.sin(a) * 0.035;
    const tz = Math.cos(a) * 0.035;
    pos.push(
      cx - tx,
      0,
      cz - tz,
      cx + tx,
      0,
      cz + tz,
      cx + Math.cos(a) * lean,
      h,
      cz + Math.sin(a) * lean,
    );
    for (const c of [BASE, BASE, TIP]) col.push(c.r, c.g, c.b);
    for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

function tuftMaterial(): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'tuft_sway';
  m.onBeforeCompile = (shader) => {
    shareAmbientUniforms(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uAmp;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float tPh = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 1.1;
float tW = clamp(position.y * 3.0, 0.0, 1.0);
transformed.x += (sin(uTime * 2.0 + tPh) + 0.5 * sin(uTime * 3.1 + tPh * 1.7)) * 0.07 * tW * uAmp;
transformed.z += cos(uTime * 1.7 + tPh) * 0.05 * tW * uAmp;`,
      );
    // Blades are thin and double-sided: light them like the ground (up normal), not as dark flipped back faces.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
    );
  };
  return m;
}

export interface Tufts {
  readonly mesh: THREE.InstancedMesh;
  /** Instances currently drawn. */
  readonly count: number;
  setSource(src: ShoreSource | null): void;
  /** Footprints (tiles) that must stay bare: buildings. */
  setBlockers(rects: readonly Rect[]): void;
  /** Re-place tufts around tile (x, y) when it moved enough (or the source/blockers changed). */
  update(x: number, y: number): void;
  dispose(): void;
}

/** Instanced grass tufts around the follow target: grass tiles only, none beside paths/water/buildings. */
export function createTufts(touch: boolean): Tufts {
  const per = touch ? TUFTS_PER_TILE.touch : TUFTS_PER_TILE.desktop;
  const side = TUFT_RADIUS * 2 + 1;
  const geo = tuftGeometry();
  const mat = tuftMaterial();
  const mesh = new THREE.InstancedMesh(geo, mat, side * side * per);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.name = 'tufts';
  let src: ShoreSource | null = null;
  let blockers: readonly Rect[] = [];
  let at: { x: number; y: number } | null = null;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const blocked = (x: number, y: number): boolean => {
    for (const r of blockers)
      if (x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h) return true;
    return false;
  };
  /** Bare grass interior: the tile and its 8 neighbours are all plain grass (paths/sand/water get none). */
  const grassy = (x: number, y: number): boolean => {
    if (!src) return false;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) if (src.kindAt(x + i, y + j) !== 'grass') return false;
    return !isShoreTile(src, x, y) && !blocked(x, y);
  };

  function rebuild(cx: number, cy: number): void {
    let n = 0;
    if (src) {
      for (let y = cy - TUFT_RADIUS; y <= cy + TUFT_RADIUS; y++) {
        for (let x = cx - TUFT_RADIUS; x <= cx + TUFT_RADIUS; x++) {
          if (x < 0 || y < 0 || x >= src.width || y >= src.height || !grassy(x, y)) continue;
          const id = `${x},${y}`;
          // Patchy: noise decides how many of the candidates this tile keeps.
          const dens = vnoise(41, x / 640, y / 640, 160);
          const keep = Math.min(per, Math.round(dens * dens * (per + 1.5)));
          for (let k = 0; k < keep; k++) {
            const px = x + 0.1 + hash01(id, k * 3) * 0.8;
            const pz = y + 0.1 + hash01(id, k * 3 + 1) * 0.8;
            const d = Math.hypot(px - cx - 0.5, pz - cy - 0.5);
            const fade = Math.min(1, Math.max(0, (TUFT_RADIUS - d) / 3));
            if (fade <= 0) continue;
            const sc = (0.75 + hash01(id, k * 3 + 2) * 0.5) * fade;
            q.setFromAxisAngle(up, hash01(id, k + 50) * Math.PI * 2);
            m4.compose(p.set(px, 0, pz), q, s.set(sc, sc, sc));
            mesh.setMatrixAt(n++, m4);
          }
        }
      }
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    at = { x: cx, y: cy };
  }

  return {
    mesh,
    get count() {
      return mesh.count;
    },
    setSource(next) {
      src = next;
      at = null;
    },
    setBlockers(rects) {
      blockers = rects;
      at = null;
    },
    update(x, y) {
      if (at && Math.hypot(x - at.x, y - at.y) < RECENTER) return;
      rebuild(Math.round(x), Math.round(y));
    },
    dispose() {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
