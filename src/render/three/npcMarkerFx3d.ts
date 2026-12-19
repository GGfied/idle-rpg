import * as THREE from 'three';
import type { MotionLevel3d } from './anim3d';
import { PHONE_MAX_WIDTH, TEXT_CSS_PX } from './feedback3d';
import { clearDisposableMap, onSharedReset } from './sharedResources3d';
import { npcMarkerSource, type NpcMarkerKind } from '@render/npcMarkerIcons';

/** Bobbing quest marker ("!" / "?") above an NPC nameplate. Shop/bank kinds are minimap-only (nothing floats). */
export const MARKER_CSS_PX = 24;
const GAP_PX = 4;
const LABEL_LIFT = 0.55; // same world lift as the nameplate
export const BOB_CSS_PX = 4;
export const BOB_HZ = 0.9;

export type MarkerTexture = (kind: NpcMarkerKind) => THREE.Texture;

export function canvasMarkerTexture(kind: NpcMarkerKind): THREE.Texture {
  const src = npcMarkerSource(kind);
  if (typeof document === 'undefined' || !src) return new THREE.Texture();
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      cv.getContext('2d')?.drawImage(img, 0, 0, 64, 64);
      tex.needsUpdate = true;
    };
    img.src = src.url;
  }
  return tex;
}

const mats = new Map<string, THREE.SpriteMaterial>();
const texs = new Map<string, THREE.Texture>();
onSharedReset(() => {
  clearDisposableMap(mats);
  clearDisposableMap(texs);
});
function material(kind: NpcMarkerKind, make: MarkerTexture): THREE.SpriteMaterial {
  let m = mats.get(kind);
  if (!m) {
    let t = texs.get(kind);
    if (!t) texs.set(kind, (t = make(kind)));
    m = new THREE.SpriteMaterial({
      map: t,
      transparent: true,
      depthTest: false,
      sizeAttenuation: false,
    });
    mats.set(kind, m);
  }
  return m;
}

export interface NpcMarkerFx3d {
  /** Set/swap/remove (null) the marker of a figure. Non-overhead kinds are remembered but draw nothing. */
  set(id: string, kind: NpcMarkerKind | null): void;
  clear(id: string): void;
  update(
    dt: number,
    motion: MotionLevel3d,
    camera: THREE.Camera,
    viewH: number,
    viewW: number,
  ): void;
  stats(): { markers: number };
  dispose(): void;
}

export function createNpcMarkerFx3d(
  scene: THREE.Scene,
  anchor: (id: string, out: THREE.Vector3) => boolean,
  texture: MarkerTexture = canvasMarkerTexture,
): NpcMarkerFx3d {
  const sprites = new Map<string, { kind: NpcMarkerKind; sprite: THREE.Sprite }>();
  const tmp = new THREE.Vector3();
  let clock = 0;
  const drop = (id: string) => {
    const e = sprites.get(id);
    if (e) scene.remove(e.sprite);
    sprites.delete(id);
  };
  return {
    set(id, kind) {
      const src = kind ? npcMarkerSource(kind) : undefined;
      if (!kind || !src?.overhead) return drop(id);
      const old = sprites.get(id);
      if (old?.kind === kind) return;
      if (old) {
        old.kind = kind;
        old.sprite.material = material(kind, texture);
        return;
      }
      const s = new THREE.Sprite(material(kind, texture));
      s.name = 'npcMarker';
      s.renderOrder = 22;
      s.center.set(0.5, 0);
      s.raycast = () => {};
      s.visible = false;
      scene.add(s);
      sprites.set(id, { kind, sprite: s });
    },
    clear: drop,
    update(dt, motion, camera, viewH, viewW) {
      clock += dt;
      if (sprites.size === 0) return;
      const phone = viewW <= PHONE_MAX_WIDTH;
      const labelH = TEXT_CSS_PX.label[phone ? 'phone' : 'desktop'] * 1.5;
      const p11 = camera.projectionMatrix.elements[5] || 1;
      const k = (2 * MARKER_CSS_PX) / (Math.max(1, viewH) * p11);
      const m = camera.matrixWorld.elements;
      const mot = motion === 'off' ? 0 : motion === 'reduced' ? 0.5 : 1;
      const bob = Math.sin(clock * Math.PI * 2 * BOB_HZ) * 0.5 + 0.5;
      for (const [id, e] of sprites) {
        if (!anchor(id, tmp)) {
          e.sprite.visible = false;
          continue;
        }
        tmp.y += LABEL_LIFT;
        const wpp = (2 * camera.position.distanceTo(tmp)) / (Math.max(1, viewH) * p11);
        const up = (labelH + GAP_PX + BOB_CSS_PX * bob * mot) * wpp;
        e.sprite.position.set(tmp.x + m[4]! * up, tmp.y + m[5]! * up, tmp.z + m[6]! * up);
        e.sprite.scale.set(k, k, 1);
        e.sprite.visible = true;
      }
    },
    stats: () => ({ markers: sprites.size }),
    dispose() {
      for (const id of [...sprites.keys()]) drop(id);
    },
  };
}
