import * as THREE from 'three';

/** Largest render-target side; the snapshot is tiny, so the readback stays ~256 KB. */
export const MINIMAP_MAX_PX = 256;
/** Camera height above the ground; far plane covers every tree/roof. */
const CAM_HEIGHT = 60;

export interface MinimapOptions {
  radiusTiles: number;
  /** Wanted square size in device pixels (capped at MINIMAP_MAX_PX). */
  sizePx: number;
  rotateWithCamera: boolean;
}

/** The slice of the renderer the pass needs (all real WebGLRenderer methods). */
export interface MinimapRenderer {
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  setRenderTarget?(t: THREE.WebGLRenderTarget | null): void;
  readRenderTargetPixels?(
    t: THREE.WebGLRenderTarget,
    x: number,
    y: number,
    w: number,
    h: number,
    buf: Uint8Array,
  ): void;
}

/** Canvas surface we copy into; a 2D canvas or an OffscreenCanvas both fit. */
export interface MinimapCanvas {
  width: number;
  height: number;
  getContext(id: '2d'): {
    putImageData(d: ImageData, x: number, y: number): void;
  } | null;
}

export interface MinimapPassInput {
  renderer: MinimapRenderer;
  scene: THREE.Scene;
  /** Roots hidden for the pass (figures, monsters); all Sprites are hidden too (labels, markers, float text). */
  hide: readonly THREE.Object3D[];
  /** Roof materials forced opaque for the pass. */
  roofMats: readonly THREE.Material[];
  follow: { x: number; y: number };
  cameraYaw: number;
}

export function clampMinimapPx(sizePx: number): number {
  return Math.max(1, Math.min(MINIMAP_MAX_PX, Math.floor(sizePx) || 1));
}

/** Yaw the snapshot is rotated by (the overlay arrow/dots rotate by the same amount). */
export function snapshotYaw(cameraYaw: number, rotate: boolean): number {
  return rotate ? cameraYaw : 0;
}

/**
 * Top-down orthographic view over the follow target (tile centre = x + 0.5). Screen-up is the
 * camera's forward direction when rotating, else north (-z).
 */
export function aimMinimapCamera(
  cam: THREE.OrthographicCamera,
  follow: { x: number; y: number },
  radius: number,
  yaw: number,
): void {
  cam.left = -radius;
  cam.right = radius;
  cam.top = radius;
  cam.bottom = -radius;
  cam.near = 0.1;
  cam.far = CAM_HEIGHT * 2;
  const cx = follow.x + 0.5;
  const cz = follow.y + 0.5;
  cam.position.set(cx, CAM_HEIGHT, cz);
  cam.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  cam.lookAt(cx, 0, cz);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}

export interface MinimapPass {
  /** Render and copy into `target`; returns the yaw applied. */
  render(target: MinimapCanvas, input: MinimapPassInput, opts: MinimapOptions): number;
  readonly camera: THREE.OrthographicCamera;
  /** Current render-target side in px (0 before first use). */
  size(): number;
  dispose(): void;
}

export function createMinimapPass(): MinimapPass {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, CAM_HEIGHT * 2);
  let rt: THREE.WebGLRenderTarget | null = null;
  let px = 0;
  let buf = new Uint8Array(0);
  let img: ImageData | null = null;

  return {
    camera,
    size: () => px,
    render(target, input, opts) {
      const { renderer, scene } = input;
      if (!renderer.setRenderTarget || !renderer.readRenderTargetPixels) return 0;
      const n = clampMinimapPx(opts.sizePx);
      if (!rt || n !== px) {
        rt?.dispose();
        rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true });
        rt.texture.colorSpace = THREE.SRGBColorSpace;
        px = n;
        buf = new Uint8Array(n * n * 4);
        img = typeof ImageData === 'undefined' ? null : new ImageData(n, n);
      }
      const yaw = snapshotYaw(input.cameraYaw, opts.rotateWithCamera);
      aimMinimapCamera(camera, input.follow, Math.max(1, opts.radiusTiles), yaw);

      // Hide everything the overlay draws itself; remember flags to restore afterwards.
      const hidden: THREE.Object3D[] = [];
      const hideObj = (o: THREE.Object3D) => {
        if (o.visible) {
          o.visible = false;
          hidden.push(o);
        }
      };
      for (const o of input.hide) hideObj(o);
      scene.traverse((o) => {
        if ((o as THREE.Sprite).isSprite) hideObj(o);
      });
      const roofs = input.roofMats.map((m) => ({
        m,
        o: m.opacity,
        t: m.transparent,
        d: m.depthWrite,
      }));
      for (const r of roofs) {
        r.m.opacity = 1;
        r.m.transparent = false;
        r.m.depthWrite = true;
      }
      const fog = scene.fog;
      scene.fog = null;
      try {
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(rt, 0, 0, n, n, buf);
      } finally {
        renderer.setRenderTarget(null);
        scene.fog = fog;
        for (const r of roofs) {
          r.m.opacity = r.o;
          r.m.transparent = r.t;
          r.m.depthWrite = r.d;
        }
        for (const o of hidden) o.visible = true;
      }

      // GL rows run bottom-up: flip while copying, then one putImageData.
      if (img && 'width' in target) {
        if (target.width !== n) target.width = n;
        if (target.height !== n) target.height = n;
        const d = img.data;
        const row = n * 4;
        for (let y = 0; y < n; y++) d.set(buf.subarray((n - 1 - y) * row, (n - y) * row), y * row);
        target.getContext('2d')?.putImageData(img, 0, 0);
      }
      return yaw;
    },
    dispose() {
      rt?.dispose();
      rt = null;
      px = 0;
    },
  };
}
