import * as THREE from 'three';
import type { TileSource } from '@render/tilemap';
import { tileColor, tileNoise, type TilePalette } from '@render/palette';
import { PALETTE_3D, WATER_OPACITY_3D } from './palette3d';

export const WATER_SURFACE_Y = -0.12;
export const SEABED_Y = -0.45;
const WATER_COLOR = 0x346c72;
/** Per-tile vertical wobble (world units): 0, because offset neighbours leave sky-coloured cracks. */
const NOISE_HEIGHT = 0;

export interface GroundOptions {
  chunkSize: number;
  palette?: TilePalette;
}

export interface Ground3d {
  group: THREE.Group;
  /** Land meshes, one per chunk. */
  land: THREE.Mesh[];
  /** Water meshes, one per chunk that has water. */
  water: THREE.Mesh[];
  dispose(): void;
}

const TMP = new THREE.Color();

class QuadBuilder {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  quad(x: number, y: number, z: number, color: number): void {
    const b = this.pos.length / 3;
    this.pos.push(x, y, z, x + 1, y, z, x + 1, y, z + 1, x, y, z + 1);
    // Hex values are sRGB; the renderer outputs sRGB, so vertex colours must be linear.
    TMP.setHex(color);
    for (let i = 0; i < 4; i++) this.col.push(TMP.r, TMP.g, TMP.b);
    this.idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  mesh(material: THREE.Material): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, material);
  }
}

/** Build merged ground meshes: one land mesh per chunk plus one water mesh per chunk with water. */
export function buildGround(src: TileSource, opts: GroundOptions): Ground3d {
  const palette = opts.palette ?? PALETTE_3D;
  const cs = Math.max(1, Math.floor(opts.chunkSize));
  const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const waterMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: WATER_OPACITY_3D,
    depthWrite: false,
  });
  const group = new THREE.Group();
  const land: THREE.Mesh[] = [];
  const water: THREE.Mesh[] = [];
  for (let cy = 0; cy * cs < src.height; cy++) {
    for (let cx = 0; cx * cs < src.width; cx++) {
      const lb = new QuadBuilder();
      const wb = new QuadBuilder();
      const x1 = Math.min(src.width, (cx + 1) * cs);
      const y1 = Math.min(src.height, (cy + 1) * cs);
      for (let y = cy * cs; y < y1; y++) {
        for (let x = cx * cs; x < x1; x++) {
          const kind = src.kindAt(x, y);
          if (kind === undefined) continue;
          if (kind === 'water') {
            lb.quad(x, SEABED_Y, y, tileColor('sand', x, y, palette));
            wb.quad(x, WATER_SURFACE_Y, y, tileColor('water', x, y, palette) || WATER_COLOR);
          } else {
            lb.quad(x, (tileNoise(x, y) - 0.5) * NOISE_HEIGHT, y, tileColor(kind, x, y, palette));
          }
        }
      }
      if (lb.idx.length) {
        const m = lb.mesh(landMat);
        m.name = `land_${cx}_${cy}`;
        land.push(m);
        group.add(m);
      }
      if (wb.idx.length) {
        const m = wb.mesh(waterMat);
        m.name = `water_${cx}_${cy}`;
        m.renderOrder = 1;
        water.push(m);
        group.add(m);
      }
    }
  }
  return {
    group,
    land,
    water,
    dispose() {
      for (const m of [...land, ...water]) m.geometry.dispose();
      landMat.dispose();
      waterMat.dispose();
    },
  };
}
