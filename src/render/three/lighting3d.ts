import * as THREE from 'three';
import { SKY_HORIZON, SKY_ZENITH } from './palette3d';

export type ShadowMode = 'auto' | 'on' | 'off';
export interface ShadowPlan {
  enabled: boolean;
  /** Shadow map side in texels. */
  size: number;
}
/** Half-width of the shadow frustum around the follow target (world units). */
export const SHADOW_HALF = 20;
export const SHADOW_SIZE_DESKTOP = 1024;
export const SHADOW_SIZE_TOUCH = 512;
export const TONE_EXPOSURE = 1.35;

/**
 * Decide the shadow map for a device class. auto: desktop 1024, touch 512, but off on low-end touch devices
 * (<= 4 cores); on: always, 512 on touch; off: never.
 */
export function planShadows(mode: ShadowMode, touch: boolean, lowEnd: boolean): ShadowPlan {
  const size = touch ? SHADOW_SIZE_TOUCH : SHADOW_SIZE_DESKTOP;
  if (mode === 'off') return { enabled: false, size };
  if (mode === 'auto' && touch && lowEnd) return { enabled: false, size };
  return { enabled: true, size };
}

export function isLowEnd(): boolean {
  const n = (globalThis as { navigator?: { hardwareConcurrency?: number } }).navigator
    ?.hardwareConcurrency;
  return n !== undefined && n <= 4;
}

/** The renderer fields lighting touches (a real WebGLRenderer has them all; tests inject plain objects). */
export interface LightingRenderer {
  toneMapping?: THREE.ToneMapping;
  toneMappingExposure?: number;
  outputColorSpace?: string;
  shadowMap?: { enabled: boolean; type: THREE.ShadowMapType };
}
export function configureRenderer(r: LightingRenderer, plan: ShadowPlan): void {
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = TONE_EXPOSURE;
  if (r.shadowMap) {
    r.shadowMap.enabled = plan.enabled;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
  }
}

/** Flag every mesh below `root` (skips invisible hit boxes and non-opaque helpers). */
export function markShadows(root: THREE.Object3D, cast: boolean, receive: boolean): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.Material | undefined;
    if (mat && (mat.visible === false || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial))
      return;
    m.castShadow = cast;
    m.receiveShadow = receive;
  });
}

export interface Lighting {
  sun: THREE.DirectionalLight;
  sky: THREE.Mesh;
  plan: ShadowPlan;
  /** Move the sun and shadow frustum to the follow target (world x,z) and the sky dome to the camera. */
  update(x: number, z: number, camera: THREE.Camera): void;
  dispose(): void;
}

const SUN_DIR = new THREE.Vector3(-22, 18, 12);

function skyDome(): THREE.Mesh {
  const g = new THREE.SphereGeometry(60, 16, 10);
  const pos = g.getAttribute('position');
  const hz = new THREE.Color(SKY_HORIZON);
  const ze = new THREE.Color(SKY_ZENITH);
  const c = new THREE.Color();
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, pos.getY(i) / 60));
    c.copy(hz).lerp(ze, Math.pow(t, 0.6));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  m.renderOrder = -1000;
  m.frustumCulled = false;
  m.name = 'sky';
  return m;
}

/** Warm low sun + cool sky fill + gradient sky dome + haze fog. */
export function createLighting(scene: THREE.Scene, plan: ShadowPlan): Lighting {
  scene.background = new THREE.Color(SKY_HORIZON);
  scene.fog = new THREE.Fog(SKY_HORIZON, 30, 70);
  scene.add(new THREE.HemisphereLight(0xaec4dc, 0x5a5040, 1.25));
  const sun = new THREE.DirectionalLight(0xffdcb0, 2.0);
  sun.position.copy(SUN_DIR);
  scene.add(sun, sun.target);
  sun.castShadow = plan.enabled;
  if (plan.enabled) {
    sun.shadow.mapSize.set(plan.size, plan.size);
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -SHADOW_HALF;
    cam.right = cam.top = SHADOW_HALF;
    cam.near = 1;
    cam.far = 90;
    cam.updateProjectionMatrix();
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    sun.shadow.radius = 2.5;
  }
  const sky = skyDome();
  scene.add(sky);
  const texel = (SHADOW_HALF * 2) / plan.size;
  return {
    sun,
    sky,
    plan,
    update(x, z, camera) {
      // Snap to shadow texels so the map does not shimmer while the target glides.
      const sx = Math.round(x / texel) * texel;
      const sz = Math.round(z / texel) * texel;
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx + SUN_DIR.x, SUN_DIR.y, sz + SUN_DIR.z);
      sun.target.updateMatrixWorld();
      sky.position.copy(camera.position);
    },
    dispose() {
      sun.shadow.map?.dispose();
      sky.geometry.dispose();
      (sky.material as THREE.Material).dispose();
    },
  };
}
