import * as THREE from 'three';
import { buildItemModel, createIconLights, frameIconCamera, iconTiltFor } from './itemModels3d';

/**
 * Renders an item model with the shared icon camera + lights onto a transparent canvas and returns PNG bytes
 * (as a data URL). Used only by the bake page (render/three/bake) that writes assets/sprites/items3d/*.png.
 */
export interface IconBaker {
  bake(id: string, size: number): string | null;
  dispose(): void;
}

const OUTLINE = [26, 16, 8];

/**
 * Post-process on the alpha: a dark outline (1 px per 64 px of icon size) round the silhouette and a soft drop
 * shadow one outline-width down-right, then the model on top. Returns a PNG data URL.
 */
export function outlined(src: HTMLCanvasElement, size: number): string {
  const r = Math.max(1, Math.round(size / 64));
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(src, 0, 0, size, size);
  const a = ctx.getImageData(0, 0, size, size).data;
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < size && y < size && a[(y * size + x) * 4 + 3]! > 40;
  const near = (x: number, y: number, rad: number): boolean => {
    for (let dy = -rad; dy <= rad; dy++)
      for (let dx = -rad; dx <= rad; dx++)
        if (dx * dx + dy * dy <= rad * rad + 1 && solid(x + dx, y + dy)) return true;
    return false;
  };
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (near(x, y, r)) {
        d[i] = OUTLINE[0]!;
        d[i + 1] = OUTLINE[1]!;
        d[i + 2] = OUTLINE[2]!;
        d[i + 3] = 255;
      } else if (near(x - r, y - r, r)) {
        d[i + 3] = 90;
      }
    }
  ctx.clearRect(0, 0, size, size);
  ctx.putImageData(img, 0, 0);
  ctx.drawImage(src, 0, 0, size, size);
  return out.toDataURL('image/png');
}

export function createIconBaker(): IconBaker {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(createIconLights());
  return {
    bake(id, size) {
      const model = buildItemModel(id);
      if (!model) return null;
      renderer.setSize(size, size, false);
      const cam = frameIconCamera(model, iconTiltFor(id));
      scene.add(model);
      renderer.clear();
      renderer.render(scene, cam);
      scene.remove(model);
      return outlined(canvas, size);
    },
    dispose() {
      renderer.dispose();
    },
  };
}
