import * as THREE from 'three';
import type { MotionLevel3d } from './anim3d';

/** Makes a texture + pixel size for a text string (injected in tests; default draws on a canvas). */
export type TextTexture = (
  text: string,
  color: string,
  splat?: SplatKind,
) => { tex: THREE.Texture; w: number; h: number };

/** OSRS-style hit splat: filled disc behind a bold white number. */
export type SplatKind = 'hit' | 'miss';
export const SPLAT_FILL = { hit: '#d42a2a', miss: '#2f6fe0' } as const;
export const SPLAT_RIM = { hit: '#7a1010', miss: '#143a8a' } as const;
/** Disc diameter in desktop CSS px (scaled like float text on phones). */
export const SPLAT_DISC_PX = 24;
export const SPLAT_LIFE = 1.0;
export const SPLAT_HOLD = 0.6;
export const SPLAT_POP_TIME = 0.12;
export const SPLAT_POP_SCALE = 1.3;
export const SPLAT_RISE = 0.2;
/** Rapid splats on one target fan out sideways: slot -> CSS px (like 2D SPLAT_STACK_PX). */
export const SPLAT_FAN_PX = [0, 14, -14, 28, -28, 42, -42] as const;

export const CLICK_LIFE = 0.6;
export const FLOAT_LIFE = 1.2;
export const BURST_LIFE = 0.7;
export const FLOAT_RISE = 1.1;
export const FLOAT_STACK_STEP = 0.32;
export const MAX_FLOATS = 24;
export const MAX_MARKERS = 4;
export const BURST_PARTICLES = 10;
export const MAX_BURSTS = 3;
/** 2D click marker colours (vfx clickMarker). */
export const MARKER_COLORS = { walk: 0xffee33, action: 0xff3b30 } as const;
const LABEL_PX = 13;
const FLOAT_PX = 15;
/** Phones (CSS width <= this) get smaller text; sizes are fixed CSS px, never a share of the viewport. */
export const PHONE_MAX_WIDTH = 767;
export const TEXT_CSS_PX = {
  label: { phone: 11.5, desktop: 13 },
  float: { phone: 13, desktop: 15 },
} as const;
const CACHE_MAX = 160;
const PHONE_FAN = 13 / 15;
const fanPhone = (viewW: number) => viewW <= PHONE_MAX_WIDTH;

export function canvasTextTexture(
  text: string,
  color: string,
  px: number,
  splat?: SplatKind,
): ReturnType<TextTexture> {
  if (splat) return canvasSplatTexture(text, splat, px);
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const font = `bold ${px * dpr}px sans-serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 8 * dpr;
  const h = Math.ceil(px * 1.5 * dpr);
  c.width = w;
  c.height = h;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3 * dpr;
  ctx.strokeStyle = '#000000';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, w / 2, h / 2);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, w: w / dpr, h: h / dpr };
}

function canvasSplatTexture(text: string, kind: SplatKind, px: number): ReturnType<TextTexture> {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const size = Math.ceil((SPLAT_DISC_PX + 4) * dpr);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const r = (SPLAT_DISC_PX / 2) * dpr;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
  ctx.fillStyle = SPLAT_FILL[kind];
  ctx.fill();
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = SPLAT_RIM[kind];
  ctx.stroke();
  const fs = Math.round((px - 2) * dpr);
  ctx.font = `bold ${fs}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.5 * dpr;
  ctx.strokeStyle = '#000000';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, size / 2, size / 2 + dpr);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, size / 2, size / 2 + dpr);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, w: size / dpr, h: size / dpr };
}

interface Label {
  sprite: THREE.Sprite;
  text: string;
  color: string;
  h: number;
  w: number;
}
interface Float {
  sprite: THREE.Sprite;
  age: number;
  base: THREE.Vector3;
  slot: number;
  key: string;
  splat: boolean;
  fanPx: number;
}
interface Marker {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
}
interface Burst {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  dx: number;
  dz: number;
}

export interface Feedback3d {
  setLabel(id: string, text: string | null, opts?: { color?: string }): void;
  showClickMarker(x: number, y: number, kind: 'walk' | 'action'): void;
  floatText(
    at: string | { x: number; y: number },
    text: string,
    color?: string,
    opts?: { splat?: SplatKind },
  ): void;
  burst(id: string, color: number): void;
  update(
    dt: number,
    motion: MotionLevel3d,
    camera: THREE.Camera,
    viewH: number,
    viewW?: number,
  ): void;
  /** Live counts for tests. */
  stats(): { labels: number; markers: number; floats: number; bursts: number; textures: number };
  dispose(): void;
}

/** anchor(id) returns the point just above the thing (world units) or null if unknown. */
export function createFeedback3d(
  scene: THREE.Scene,
  anchor: (id: string, out: THREE.Vector3) => boolean,
  textTexture: TextTexture = (t, c, sp) => canvasTextTexture(t, c, FLOAT_PX, sp),
  labelTexture: TextTexture = (t, c) => canvasTextTexture(t, c, LABEL_PX),
): Feedback3d {
  const cache = new Map<string, ReturnType<TextTexture>>();
  const cached = (kind: 'l' | 'f', text: string, color: string, splat?: SplatKind) => {
    const k = `${kind}|${splat ?? ''}|${color}|${text}`;
    let v = cache.get(k);
    if (!v) {
      if (cache.size >= CACHE_MAX) {
        const first = cache.keys().next().value as string;
        cache.get(first)!.tex.dispose();
        cache.delete(first);
      }
      v = (kind === 'l' ? labelTexture : textTexture)(text, color, splat);
      cache.set(k, v);
    }
    return v;
  };
  const newSprite = () => {
    const m = new THREE.SpriteMaterial({
      transparent: true,
      depthTest: false,
      sizeAttenuation: false,
    });
    const s = new THREE.Sprite(m);
    s.renderOrder = 20;
    s.center.set(0.5, 0.5);
    s.raycast = () => {};
    s.visible = false;
    scene.add(s);
    return s;
  };
  const setSprite = (s: THREE.Sprite, v: ReturnType<TextTexture>) => {
    (s.material as THREE.SpriteMaterial).map = v.tex;
    (s.material as THREE.SpriteMaterial).needsUpdate = true;
    s.userData.w = v.w;
    s.userData.h = v.h;
  };
  /**
   * Unattenuated sprite: projected NDC height = scale * projection[1][1], so scale must be
   * 2 * cssPx / (viewH * P11). (Old code omitted P11 = 2.75, drawing text 2.75x too big.)
   * Textures are authored at the desktop px (x device pixels), then scaled to the target CSS px.
   */
  const fit = (s: THREE.Sprite, viewW: number, viewH: number, p11: number, label: boolean) => {
    const phone = viewW <= PHONE_MAX_WIDTH;
    const t = label ? TEXT_CSS_PX.label : TEXT_CSS_PX.float;
    const f = (phone ? t.phone : t.desktop) / (label ? LABEL_PX : FLOAT_PX);
    const k = (2 * f) / (Math.max(1, viewH) * p11);
    s.scale.set((s.userData.w as number) * k, (s.userData.h as number) * k, 1);
  };

  const labels = new Map<string, Label>();
  const floats: Float[] = [];
  const floatPool: THREE.Sprite[] = [];
  const markers: Marker[] = [];
  const markerPool: Marker[] = [];
  const bursts: Burst[] = [];
  const burstPool: Burst[] = [];
  const tmp = new THREE.Vector3();
  const ndc = new THREE.Vector3();

  const ringGeo = new THREE.RingGeometry(0.28, 0.4, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const dotGeo = new THREE.SphereGeometry(0.07, 6, 4);

  const onScreen = (camera: THREE.Camera, p: THREE.Vector3) => {
    ndc.copy(p).project(camera);
    return ndc.z < 1 && ndc.z > -1 && Math.abs(ndc.x) <= 1.15 && Math.abs(ndc.y) <= 1.15;
  };

  return {
    setLabel(id, text, opts) {
      const old = labels.get(id);
      if (!text) {
        if (old) {
          scene.remove(old.sprite);
          (old.sprite.material as THREE.Material).dispose();
          labels.delete(id);
        }
        return;
      }
      const color = opts?.color ?? '#ffffff';
      const l = old ?? { sprite: newSprite(), text: '', color: '', h: 2, w: 0 };
      if (l.text !== text || l.color !== color) {
        setSprite(l.sprite, cached('l', text, color));
        l.sprite.center.set(0.5, 0);
        l.text = text;
        l.color = color;
      }
      labels.set(id, l);
    },
    showClickMarker(x, y, kind) {
      let m = markerPool.pop();
      if (!m) {
        if (markers.length >= MAX_MARKERS) {
          m = markers.shift()!;
        } else {
          const mat = new THREE.MeshBasicMaterial({
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const mesh = new THREE.Mesh(ringGeo, mat);
          mesh.raycast = () => {};
          mesh.renderOrder = 5;
          scene.add(mesh);
          m = { mesh, mat, age: 0 };
        }
      }
      m.age = 0;
      m.mat.color.setHex(MARKER_COLORS[kind]);
      m.mat.opacity = 1;
      m.mesh.position.set(x + 0.5, 0.06, y + 0.5);
      m.mesh.scale.setScalar(1);
      m.mesh.visible = true;
      markers.push(m);
    },
    floatText(at, text, color = '#ffffff', opts) {
      const splat = opts?.splat;
      const key = typeof at === 'string' ? at : `${at.x},${at.y}`;
      if (typeof at === 'string') {
        if (!anchor(at, tmp)) return;
      } else tmp.set(at.x + 0.5, 1.2, at.y + 0.5);
      let s = floatPool.pop();
      if (!s) {
        if (floats.length >= MAX_FLOATS) {
          const old = floats.shift()!;
          old.sprite.visible = false;
          s = old.sprite;
        } else s = newSprite();
      }
      let slot = 0;
      for (const f of floats) {
        if (f.key === key && !!f.splat === !!splat && f.slot >= slot) slot = f.slot + 1;
      }
      setSprite(s, cached('f', text, color, splat));
      const fanPx = splat ? SPLAT_FAN_PX[slot % SPLAT_FAN_PX.length]! : 0;
      floats.push({ sprite: s, age: 0, base: tmp.clone(), slot, key, splat: !!splat, fanPx });
    },
    burst(id, color) {
      if (!anchor(id, tmp)) return;
      let b: Burst | undefined;
      for (let i = 0; i < BURST_PARTICLES; i++) {
        b = burstPool.pop();
        if (!b) {
          if (bursts.length >= MAX_BURSTS * BURST_PARTICLES) b = bursts.shift()!;
          else {
            const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
            const mesh = new THREE.Mesh(dotGeo, mat);
            mesh.raycast = () => {};
            scene.add(mesh);
            b = { mesh, mat, age: 0, dx: 0, dz: 0 };
          }
        }
        const a = (i / BURST_PARTICLES) * Math.PI * 2;
        b.dx = Math.cos(a);
        b.dz = Math.sin(a);
        b.age = 0;
        b.mat.color.setHex(color);
        b.mat.opacity = 1;
        b.mesh.position.set(tmp.x + b.dx * 0.3, tmp.y * 0.6, tmp.z + b.dz * 0.3);
        b.mesh.visible = true;
        b.mesh.userData.cy = tmp.y * 0.6;
        b.mesh.userData.cx = tmp.x;
        b.mesh.userData.cz = tmp.z;
        bursts.push(b);
      }
    },
    update(dt, motion, camera, viewH, viewW = 1280) {
      const p11 = camera.projectionMatrix.elements[5] || 1;
      // labels follow anchors
      for (const [id, l] of labels) {
        const s = l.sprite;
        if (!anchor(id, tmp)) {
          s.visible = false;
          continue;
        }
        tmp.y += 0.55;
        s.position.copy(tmp);
        fit(s, viewW, viewH, p11, true);
        // anchor sits above the figure; the sprite's bottom edge rests on it
        s.visible = onScreen(camera, tmp);
      }
      for (let i = markers.length - 1; i >= 0; i--) {
        const m = markers[i]!;
        m.age += dt;
        const t = m.age / CLICK_LIFE;
        if (t >= 1) {
          m.mesh.visible = false;
          markers.splice(i, 1);
          markerPool.push(m);
          continue;
        }
        m.mat.opacity = 1 - t;
        m.mesh.scale.setScalar(motion === 'off' ? 1 : 1.2 - 0.7 * t);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]!;
        f.age += dt;
        const t = f.age / (f.splat ? SPLAT_LIFE : FLOAT_LIFE);
        const s = f.sprite;
        if (t >= 1) {
          s.visible = false;
          floats.splice(i, 1);
          floatPool.push(s);
          continue;
        }
        const mot = motion === 'off' ? 0 : motion === 'reduced' ? 0.5 : 1;
        if (f.splat) {
          const hold = SPLAT_HOLD / SPLAT_LIFE;
          s.position.set(f.base.x, f.base.y + t * SPLAT_RISE * mot, f.base.z);
          if (f.fanPx !== 0) {
            // sideways along the camera's right vector; px -> world at the splat's depth
            const e = camera.matrixWorld.elements;
            const d = camera.position.distanceTo(f.base);
            const wpp = (2 * d) / (Math.max(1, viewH) * p11);
            const sh = f.fanPx * wpp * (fanPhone(viewW) ? PHONE_FAN : 1);
            s.position.x += e[0]! * sh;
            s.position.y += e[1]! * sh;
            s.position.z += e[2]! * sh;
          }
          (s.material as THREE.SpriteMaterial).opacity = t < hold ? 1 : 1 - (t - hold) / (1 - hold);
          fit(s, viewW, viewH, p11, false);
          if (motion !== 'off' && f.age < SPLAT_POP_TIME) {
            const pop = 1 + (SPLAT_POP_SCALE - 1) * (1 - f.age / SPLAT_POP_TIME);
            s.scale.x *= pop;
            s.scale.y *= pop;
          }
        } else {
          const rise = t * FLOAT_RISE * mot;
          s.position.set(f.base.x, f.base.y + rise + f.slot * FLOAT_STACK_STEP, f.base.z);
          (s.material as THREE.SpriteMaterial).opacity = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
          fit(s, viewW, viewH, p11, false);
        }
        s.visible = onScreen(camera, s.position);
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]!;
        b.age += dt;
        const t = b.age / BURST_LIFE;
        if (t >= 1) {
          b.mesh.visible = false;
          bursts.splice(i, 1);
          burstPool.push(b);
          continue;
        }
        const r = 0.3 + t * 0.9;
        b.mesh.position.set(
          (b.mesh.userData.cx as number) + b.dx * r,
          (b.mesh.userData.cy as number) + t * 0.6,
          (b.mesh.userData.cz as number) + b.dz * r,
        );
        b.mat.opacity = 1 - t;
      }
    },
    stats: () => ({
      labels: labels.size,
      markers: markers.length,
      floats: floats.length,
      bursts: bursts.length,
      textures: cache.size,
    }),
    dispose() {
      for (const id of [...labels.keys()]) this.setLabel(id, null);
      for (const v of cache.values()) v.tex.dispose();
      cache.clear();
      ringGeo.dispose();
      dotGeo.dispose();
    },
  };
}
