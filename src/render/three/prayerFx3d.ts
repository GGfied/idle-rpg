import * as THREE from 'three';
import type { MotionLevel3d } from './anim3d';
import { PHONE_MAX_WIDTH, TEXT_CSS_PX } from './feedback3d';
import { clearDisposableMap, onSharedReset, trackShared } from './sharedResources3d';
import { prayerIconSource } from '@render/prayerIcons';

/** Overhead prayer icons (side by side above the label) + one soft additive ground aura per figure. */
export const ICON_CSS_PX = { phone: 20, desktop: 22 } as const;
/** Gap between icons and above the nameplate, CSS px. */
const GAP_PX = 2;
/** Approximate nameplate height (1.5 x font px) so icons sit above it. */
const LABEL_H = { phone: TEXT_CSS_PX.label.phone * 1.5, desktop: TEXT_CSS_PX.label.desktop * 1.5 };
const LABEL_LIFT = 0.55; // same world lift as the nameplate
export const AURA_RADIUS = 0.75;
export const AURA_PULSE_HZ = 0.4;

export type IconTexture = (id: string) => THREE.Texture;

/** Default: a 64 px canvas texture painted from the ONE shared icon source once its image loads. */
export function canvasIconTexture(id: string): THREE.Texture {
  const src = prayerIconSource(id);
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

const auraGeo = trackShared(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
let auraTex: THREE.Texture | null = null;
onSharedReset(() => {
  auraTex?.dispose();
  auraTex = null;
});
function auraTexture(): THREE.Texture {
  if (auraTex) return auraTex;
  if (typeof document === 'undefined') return (auraTex = new THREE.Texture());
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  if (g) {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,0.15)');
    r.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    r.addColorStop(0.78, 'rgba(255,255,255,0.75)');
    r.addColorStop(0.9, 'rgba(255,255,255,0.3)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }
  auraTex = new THREE.CanvasTexture(cv);
  return auraTex;
}

const iconMats = new Map<string, THREE.SpriteMaterial>();
const iconTexs = new Map<string, THREE.Texture>();
onSharedReset(() => {
  clearDisposableMap(iconMats);
  clearDisposableMap(iconTexs);
});
function iconMaterial(id: string, make: IconTexture): THREE.SpriteMaterial {
  let m = iconMats.get(id);
  if (!m) {
    let t = iconTexs.get(id);
    if (!t) iconTexs.set(id, (t = make(id)));
    m = new THREE.SpriteMaterial({
      map: t,
      transparent: true,
      depthTest: false,
      sizeAttenuation: false,
    });
    iconMats.set(id, m);
  }
  return m;
}

interface Entry {
  ids: string[];
  icons: THREE.Sprite[];
  aura: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  group: THREE.Object3D;
}

export interface PrayerFx3d {
  /** Replace the active prayers of a figure (unknown ids ignored). Returns the ids newly switched on. */
  set(id: string, ids: readonly string[], group: THREE.Object3D | null): string[];
  /** Drop everything for a figure (call when it is removed). */
  clear(id: string): void;
  update(
    dt: number,
    motion: MotionLevel3d,
    camera: THREE.Camera,
    viewH: number,
    viewW: number,
  ): void;
  stats(): { figures: number; icons: number; auras: number };
  dispose(): void;
}

export function createPrayerFx3d(
  scene: THREE.Scene,
  anchor: (id: string, out: THREE.Vector3) => boolean,
  iconTexture: IconTexture = canvasIconTexture,
): PrayerFx3d {
  const entries = new Map<string, Entry>();
  const tmp = new THREE.Vector3();
  const col = new THREE.Color();
  let clock = 0;

  const drop = (e: Entry) => {
    for (const s of e.icons) scene.remove(s);
    e.group.remove(e.aura);
    e.mat.dispose();
  };
  const tint = (e: Entry) => {
    let r = 0;
    let g = 0;
    let b = 0;
    for (const id of e.ids) {
      col.setHex(prayerIconSource(id)!.color);
      r += col.r;
      g += col.g;
      b += col.b;
    }
    const n = Math.max(1, e.ids.length);
    e.mat.color.setRGB(r / n, g / n, b / n).lerp(col.setRGB(1, 1, 1), 0.12);
  };

  return {
    set(id, ids, group) {
      const next = [...new Set(ids)].filter((p) => prayerIconSource(p) !== undefined);
      const old = entries.get(id);
      if (next.length === 0 || !group) {
        if (old) {
          drop(old);
          entries.delete(id);
        }
        return [];
      }
      if (old && old.group !== group) {
        drop(old);
        entries.delete(id);
      }
      let e = entries.get(id);
      if (!e) {
        const mat = new THREE.MeshBasicMaterial({
          map: auraTexture(),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        });
        const aura = new THREE.Mesh(auraGeo, mat);
        aura.name = 'prayerAura';
        aura.raycast = () => {};
        aura.position.y = 0.05;
        aura.scale.setScalar(AURA_RADIUS * 2);
        aura.renderOrder = 4;
        group.add(aura);
        e = { ids: [], icons: [], aura, mat, group };
        entries.set(id, e);
      }
      const added = next.filter((p) => !e!.ids.includes(p));
      e.ids = next;
      while (e.icons.length > next.length) scene.remove(e.icons.pop()!);
      while (e.icons.length < next.length) {
        const s = new THREE.Sprite();
        s.name = 'prayerIcon';
        s.renderOrder = 21;
        s.center.set(0.5, 0);
        s.raycast = () => {};
        s.visible = false;
        scene.add(s);
        e.icons.push(s);
      }
      next.forEach((p, i) => (e!.icons[i]!.material = iconMaterial(p, iconTexture)));
      tint(e);
      return added;
    },
    clear(id) {
      const e = entries.get(id);
      if (e) {
        drop(e);
        entries.delete(id);
      }
    },
    update(dt, motion, camera, viewH, viewW) {
      clock += dt;
      const phone = viewW <= PHONE_MAX_WIDTH;
      const px = phone ? ICON_CSS_PX.phone : ICON_CSS_PX.desktop;
      const lift = (phone ? LABEL_H.phone : LABEL_H.desktop) + GAP_PX;
      const p11 = camera.projectionMatrix.elements[5] || 1;
      // Unattenuated sprite: scale = 2 * cssPx / (viewH * P11) (same rule as the nameplates).
      const k = (2 * px) / (Math.max(1, viewH) * p11);
      const m = camera.matrixWorld.elements;
      const mot = motion === 'off' ? 0 : motion === 'reduced' ? 0.5 : 1;
      const wave = Math.sin(clock * Math.PI * 2 * AURA_PULSE_HZ);
      for (const [id, e] of entries) {
        e.mat.opacity = 0.55 + 0.15 * wave * mot;
        e.aura.scale.setScalar(AURA_RADIUS * 2 * (1 + 0.06 * wave * mot));
        const ok = anchor(id, tmp);
        const n = e.icons.length;
        if (!ok) {
          for (const s of e.icons) s.visible = false;
          continue;
        }
        tmp.y += LABEL_LIFT;
        const d = camera.position.distanceTo(tmp);
        const wpp = (2 * d) / (Math.max(1, viewH) * p11);
        for (let i = 0; i < n; i++) {
          const s = e.icons[i]!;
          const side = (i - (n - 1) / 2) * (px + GAP_PX) * wpp;
          const up = lift * wpp;
          s.position.set(
            tmp.x + m[0]! * side + m[4]! * up,
            tmp.y + m[1]! * side + m[5]! * up,
            tmp.z + m[2]! * side + m[6]! * up,
          );
          s.scale.set(k, k, 1);
          s.visible = true;
        }
      }
    },
    stats: () => {
      let icons = 0;
      for (const e of entries.values()) icons += e.icons.length;
      return { figures: entries.size, icons, auras: entries.size };
    },
    dispose() {
      for (const e of entries.values()) drop(e);
      entries.clear();
    },
  };
}
