import * as THREE from 'three';
import { isInside, lookOf, roofStyleOf, type BuildingSource } from '@render/buildingModel';
import { merge, type Piece } from './nodes3d';
import { patchAtlas, sharedAtlasMaterial } from './texture3d';

/** The building data shape the 2D renderer already uses (features/world BuildingDef satisfies it). */
export type BuildingLike = BuildingSource;

const WALL_T = 0.28;
const DOOR_H = 1.7;
/** World height of 1 px of the 2D wall height. */
const PX = 1 / 20;
const ROOF_FADED = 0.15;
const FADE_SEC = 0.2;
const FLOOR = { house: 0x8b6f4a, hut: 0x6e5636, bank: 0xcfc6ad } as const;

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const shade = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();

/** Gable prism along x: half-length hw, half-depth hd, ridge height h. Faces wound outward. */
function prism(hw: number, hd: number, h: number): THREE.BufferGeometry {
  const A = [-hw, 0, -hd];
  const B = [hw, 0, -hd];
  const C = [hw, 0, hd];
  const D = [-hw, 0, hd];
  const R1 = [-hw, h, 0];
  const R2 = [hw, h, 0];
  const tris = [
    [A, B, R2],
    [A, R2, R1],
    [C, D, R1],
    [C, R1, R2],
    [A, R1, D],
    [B, C, R2],
  ];
  const pos: number[] = [];
  const centre = new THREE.Vector3(0, h / 3, 0);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (const t of tris) {
    a.set(t[0]![0]!, t[0]![1]!, t[0]![2]!);
    b.set(t[1]![0]!, t[1]![1]!, t[1]![2]!);
    c.set(t[2]![0]!, t[2]![1]!, t[2]![2]!);
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const mid = a.clone().add(b).add(c).divideScalar(3).sub(centre);
    const out = n.dot(mid) >= 0;
    const order = out ? [a, b, c] : [a, c, b];
    for (const v of order) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export interface BuildingHandle3d {
  group: THREE.Group;
  walls: THREE.Mesh;
  roof: THREE.Mesh;
  roofMat: THREE.MeshLambertMaterial;
  src: BuildingLike;
  /** Current roof opacity (1 solid .. ROOF_FADED). */
  alpha: number;
}

export function buildBuilding(b: BuildingLike): BuildingHandle3d {
  const { x, y, w, h } = b.rect;
  const look = lookOf(b);
  const rs = roofStyleOf(b.roof);
  const wallColor = look.wallColor ?? rs.wall;
  const roofColor = look.roofColor ?? rs.roof;
  const wallH = look.wallHeight * PX;
  const doorH = Math.min(DOOR_H, wallH - 0.2);
  const isDoor = (tx: number, ty: number) => b.doors.some((d) => d.x === tx && d.y === ty);
  const pieces: Piece[] = [
    {
      geo: box(w, 0.06, h),
      color: FLOOR[look.style],
      pos: [x + w / 2, 0.03, y + h / 2],
      cell: 'wood',
    },
  ];
  const x1 = x + w - 1;
  const y1 = y + h - 1;
  for (let ty = y; ty <= y1; ty++) {
    for (let tx = x; tx <= x1; tx++) {
      if (tx !== x && tx !== x1 && ty !== y && ty !== y1) continue;
      const door = isDoor(tx, ty);
      const hh = door ? wallH - doorH : wallH;
      const cy = door ? doorH + hh / 2 : hh / 2;
      const wc =
        look.pattern === 'dressed' ? 'stone' : look.pattern === 'planks' ? 'wallplank' : 'plaster';
      const col = look.pattern === 'planks' && (tx + ty) % 2 ? shade(wallColor, 0.92) : wallColor;
      if (door) {
        // Open door leaf hinged at one jamb, swung outward.
        const side = ty === y ? 'N' : ty === y1 ? 'S' : tx === x ? 'W' : 'E';
        const tan = side === 'N' || side === 'S' ? [1, 0] : [0, 1];
        const out =
          side === 'N' ? [0, -1] : side === 'S' ? [0, 1] : side === 'W' ? [-1, 0] : [1, 0];
        const hx = side === 'W' ? tx + WALL_T / 2 : side === 'E' ? tx + 1 - WALL_T / 2 : tx + 0.06;
        const hz = side === 'N' ? ty + WALL_T / 2 : side === 'S' ? ty + 1 - WALL_T / 2 : ty + 0.06;
        const th = 1.25;
        const dx = tan[0]! * Math.cos(th) + out[0]! * Math.sin(th);
        const dz = tan[1]! * Math.cos(th) + out[1]! * Math.sin(th);
        pieces.push({
          geo: box(0.88, doorH, 0.05),
          color: 0x8a6038,
          pos: [hx + dx * 0.44, doorH / 2, hz + dz * 0.44],
          rotY: Math.atan2(-dz, dx),
          cell: 'door',
          fit: true,
        });
      }
      // One thin box per outer edge of this perimeter tile; doors keep only a lintel.
      if (ty === y)
        pieces.push({
          geo: box(1, hh, WALL_T),
          color: col,
          pos: [tx + 0.5, cy, ty + WALL_T / 2],
          cell: wc,
        });
      if (ty === y1)
        pieces.push({
          geo: box(1, hh, WALL_T),
          color: col,
          pos: [tx + 0.5, cy, ty + 1 - WALL_T / 2],
          cell: wc,
        });
      if (tx === x)
        pieces.push({
          geo: box(WALL_T, hh, 1),
          color: col,
          pos: [tx + WALL_T / 2, cy, ty + 0.5],
          cell: wc,
        });
      if (tx === x1)
        pieces.push({
          geo: box(WALL_T, hh, 1),
          color: col,
          pos: [tx + 1 - WALL_T / 2, cy, ty + 0.5],
          cell: wc,
        });
    }
  }
  if (look.bankFront)
    for (const d of b.doors)
      pieces.push({ geo: box(1.2, 0.12, 0.5), color: 0xb8b09a, pos: [d.x + 0.5, 0.06, d.y + 1.1] });

  const walls = new THREE.Mesh(merge(pieces), sharedAtlasMaterial('object', true));
  // Roof: gable prism over the footprint plus eaves, ridge along the longer side.
  const along = w >= h;
  const long = (along ? w : h) / 2 + look.eaves;
  const short = (along ? h : w) / 2 + look.eaves;
  const rise = Math.min(1.6, Math.max(0.7, Math.min(w, h) * 0.3));
  const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  patchAtlas(roofMat, 'object');
  const rc = rs.key === 'slate' ? 'slate' : rs.key === 'thatch' ? 'thatch' : 'tile';
  const roof = new THREE.Mesh(
    merge([
      { geo: prism(long, short, rise), color: roofColor, pos: [0, 0, 0], cell: rc },
      {
        geo: box(long * 2 + 0.05, 0.1, 0.16),
        color: shade(roofColor, 0.55),
        pos: [0, rise + 0.03, 0],
        cell: rc,
      },
    ]),
    roofMat,
  );
  roof.rotation.y = along ? 0 : Math.PI / 2;
  roof.position.set(x + w / 2, wallH, y + h / 2);
  const group = new THREE.Group();
  group.name = `building_${b.id}`;
  group.add(walls, roof);
  return { group, walls, roof, roofMat, src: b, alpha: 1 };
}

/** Ease the roof toward faded (follow target inside) or solid; returns true while changing. */
export function fadeRoof(h: BuildingHandle3d, fx: number, fy: number, dt: number): void {
  const inside = isInside(h.src, Math.floor(fx + 0.5), Math.floor(fy + 0.5));
  const target = inside ? ROOF_FADED : 1;
  if (h.alpha === target) return;
  const step = ((1 - ROOF_FADED) * dt) / FADE_SEC;
  h.alpha = h.alpha < target ? Math.min(target, h.alpha + step) : Math.max(target, h.alpha - step);
  h.roofMat.opacity = h.alpha;
  const solid = h.alpha >= 1;
  h.roofMat.transparent = !solid;
  h.roofMat.depthWrite = solid;
}

export function disposeBuilding(h: BuildingHandle3d): void {
  h.walls.geometry.dispose();
  h.roof.geometry.dispose();
  h.roofMat.dispose();
}
