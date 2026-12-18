import * as THREE from 'three';
import { hash01, merge, vertexMat, type Piece } from './nodes3d';
import { hitProxy } from './props3d';
import { trackShared } from './sharedResources3d';

/** At most this many fires cast light; the lights are pooled so the shader never recompiles. */
export const MAX_FIRE_LIGHTS = 4;

const logGeo = (() => {
  const log = () => new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6).rotateZ(Math.PI / 2);
  const pieces: Piece[] = [0, 1, 2].map((i) => ({
    geo: log(),
    color: i === 1 ? 0x5a3b1f : 0x6b4a2b,
    pos: [0, 0.07, 0],
    rotY: (i * Math.PI) / 3,
  }));
  pieces.push({
    geo: new THREE.DodecahedronGeometry(0.1, 0),
    color: 0x3a3a3e,
    pos: [0.3, 0.05, 0.1],
  });
  return trackShared(merge(pieces));
})();
const FLAME_OUTER = trackShared(new THREE.MeshBasicMaterial({ color: 0xff7a1c }));
const FLAME_INNER = trackShared(new THREE.MeshBasicMaterial({ color: 0xffd23a }));
const FLAMES: { r: number; h: number; x: number; z: number; inner: boolean }[] = [
  { r: 0.2, h: 0.62, x: 0, z: 0, inner: false },
  { r: 0.13, h: 0.5, x: 0.1, z: 0.06, inner: true },
  { r: 0.1, h: 0.38, x: -0.1, z: -0.07, inner: false },
];
const flameGeos = FLAMES.map((f) =>
  trackShared(new THREE.ConeGeometry(f.r, f.h, 6).translate(0, f.h / 2, 0)),
);

export interface FireHandle3d {
  group: THREE.Group;
  flames: THREE.Mesh[];
  phase: number;
}

export function buildFire(id: string): FireHandle3d {
  const group = new THREE.Group();
  group.userData.pickId = id;
  group.add(new THREE.Mesh(logGeo, vertexMat()));
  const flames = FLAMES.map((f, i) => {
    const m = new THREE.Mesh(flameGeos[i]!, f.inner ? FLAME_INNER : FLAME_OUTER);
    m.position.set(f.x, 0.1, f.z);
    group.add(m);
    return m;
  });
  group.add(hitProxy());
  return { group, flames, phase: hash01(id, 7) * Math.PI * 2 };
}

/** Deterministic flicker factor ~0.6..1.4 for flame i at time t. */
export function flicker(phase: number, i: number, t: number): number {
  return 1 + 0.25 * Math.sin(t * 9 + phase + i * 2.1) + 0.15 * Math.sin(t * 17 + phase * 3 + i);
}

export function animateFire(f: FireHandle3d, t: number): void {
  for (let i = 0; i < f.flames.length; i++) {
    const k = flicker(f.phase, i, t);
    f.flames[i]!.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
  }
}

/** Pooled PointLights lit on the MAX_FIRE_LIGHTS fires nearest the follow target. */
export function createFireLights(scene: THREE.Scene): {
  lights: THREE.PointLight[];
  update(fires: Iterable<FireHandle3d>, fx: number, fz: number, t: number): void;
} {
  const lights: THREE.PointLight[] = [];
  for (let i = 0; i < MAX_FIRE_LIGHTS; i++) {
    const l = new THREE.PointLight(0xff9a3c, 0, 7, 2);
    scene.add(l);
    lights.push(l);
  }
  const nearest: { f: FireHandle3d; d: number }[] = [];
  return {
    lights,
    update(fires, fx, fz, t) {
      nearest.length = 0;
      for (const f of fires) {
        const dx = f.group.position.x - fx;
        const dz = f.group.position.z - fz;
        nearest.push({ f, d: dx * dx + dz * dz });
      }
      nearest.sort((a, b) => a.d - b.d);
      for (let i = 0; i < lights.length; i++) {
        const n = nearest[i];
        if (!n) {
          lights[i]!.intensity = 0;
          continue;
        }
        lights[i]!.position.set(n.f.group.position.x, 0.8, n.f.group.position.z);
        lights[i]!.intensity = 6 * flicker(n.f.phase, 0, t);
      }
    },
  };
}
