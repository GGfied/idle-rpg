import { natural } from './palette3d';
import { cellIndex, sharedAtlasMaterial } from './texture3d';
import { faceUvs } from './uvMap3d';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ROCK_LOOKS } from '@render/rockArt';
import { WATER_SURFACE_Y } from './ground3d';
import { trackShared, onSharedReset, clearDisposableMap } from './sharedResources3d';

export type NodeKind3d = 'tree' | 'rock' | 'fishingSpot';
export type NodeState3d = 'idle' | 'depleted';

/** Hash a string to 0..1 (FNV-1a), the per-id variation source. Never Math.random. */
export function hash01(s: string, salt = 0): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return (h >>> 0) / 4294967296;
}

export interface Piece {
  geo: THREE.BufferGeometry;
  color: number;
  pos: [number, number, number];
  scale?: [number, number, number];
  rotY?: number;
  /** Object-atlas cell (default 'mottle'). */
  cell?: string;
  /** Use the geometry's own 0..1 uv (door leaf) instead of face-aligned world-scale uv. */
  fit?: boolean;
}

/** Texture repeats per world unit for each object-atlas cell. */
export const CELL_REPEAT: Record<string, number> = {
  bark: 1.2,
  leaf: 1.5,
  rock: 1.3,
  mottle: 1,
  plaster: 0.5,
  stone: 0.5,
  wallplank: 0.5,
  door: 1,
  slate: 0.9,
  thatch: 0.8,
  tile: 0.8,
  wood: 1,
};

/** Merge coloured pieces into ONE non-indexed geometry with vertex colours (1 draw call per node). */
export function merge(pieces: Piece[]): THREE.BufferGeometry {
  const parts = pieces.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    const ownUv = p.fit ? (g.getAttribute('uv').array as Float32Array).slice() : undefined;
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p.pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.rotY ?? 0, 0)),
      new THREE.Vector3(...(p.scale ?? [1, 1, 1])),
    );
    g.applyMatrix4(m);
    const c = new THREE.Color(natural(p.color));
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cell = p.cell ?? 'mottle';
    g.setAttribute(
      'aUv',
      new THREE.BufferAttribute(ownUv ?? faceUvs(g, CELL_REPEAT[cell] ?? 1), 2),
    );
    const ci = cellIndex('object', cell);
    g.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(n).fill(ci), 1));
    return g;
  });
  const out = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return out;
}

const ico = (r: number) => new THREE.IcosahedronGeometry(r, 0);
const cone = (r: number, h: number, down = false) => {
  const g = new THREE.ConeGeometry(r, h, 7);
  return down ? g.rotateX(Math.PI) : g;
};
const trunkGeo = (rt: number, rb: number, h: number) => new THREE.CylinderGeometry(rt, rb, h, 6);
const dodeca = (r: number) => new THREE.DodecahedronGeometry(r, 0);

interface TreeLook {
  leaf: number;
  trunk: number;
  canopy(leaf: number): Piece[];
  trunkH: number;
  trunkR: number;
}
export const lighten = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();

/** Looks use the 2D tree kind ids (colours from render/views.ts TREE_STYLE) plus two extras. */
const TREE_LOOKS: Record<string, TreeLook> = {
  tree: {
    leaf: 0x2f7d32,
    trunk: 0x6b4a2b,
    trunkH: 1.1,
    trunkR: 0.14,
    canopy: (l) => [
      { geo: ico(0.75), color: l, pos: [0, 1.45, 0], scale: [1, 0.9, 1] },
      { geo: ico(0.5), color: lighten(l, 1.15), pos: [0.25, 2.0, 0.1] },
      { geo: ico(0.4), color: lighten(l, 0.85), pos: [-0.35, 1.2, 0.3] },
    ],
  },
  oak_tree: {
    leaf: 0x3f6b24,
    trunk: 0x5a3b1f,
    trunkH: 1.0,
    trunkR: 0.22,
    canopy: (l) => [
      { geo: ico(1.0), color: l, pos: [0, 1.5, 0], scale: [1.15, 0.8, 1.15] },
      { geo: ico(0.65), color: lighten(l, 1.15), pos: [0.5, 1.95, 0.15] },
      { geo: ico(0.6), color: lighten(l, 0.85), pos: [-0.55, 1.75, -0.2] },
    ],
  },
  willow_tree: {
    leaf: 0x6f9a3c,
    trunk: 0x6a5a40,
    trunkH: 1.2,
    trunkR: 0.17,
    canopy: (l) => [
      { geo: ico(0.7), color: l, pos: [0, 1.9, 0], scale: [1, 0.7, 1] },
      { geo: cone(0.55, 1.3, true), color: lighten(l, 0.9), pos: [0.55, 1.2, 0] },
      { geo: cone(0.55, 1.3, true), color: lighten(l, 1.1), pos: [-0.5, 1.15, 0.3] },
      { geo: cone(0.5, 1.2, true), color: lighten(l, 0.95), pos: [0, 1.1, -0.55] },
    ],
  },
  pine_tree: {
    leaf: 0x1f5a34,
    trunk: 0x4f3a24,
    trunkH: 0.9,
    trunkR: 0.12,
    canopy: (l) => [
      { geo: cone(0.85, 1.0), color: lighten(l, 0.9), pos: [0, 1.2, 0] },
      { geo: cone(0.65, 0.95), color: l, pos: [0, 1.8, 0] },
      { geo: cone(0.4, 0.9), color: lighten(l, 1.15), pos: [0, 2.4, 0] },
    ],
  },
};
const DEFAULT_TREE = 'tree';

const treeCache = new Map<string, THREE.BufferGeometry>();
onSharedReset(() => clearDisposableMap(treeCache));
function treeGeometry(look: string, stump: boolean): THREE.BufferGeometry {
  const key = `${look}${stump ? ':stump' : ''}`;
  let g = treeCache.get(key);
  if (!g) {
    const l = TREE_LOOKS[look]!;
    const h = stump ? 0.35 : l.trunkH;
    const pieces: Piece[] = [
      {
        geo: trunkGeo(l.trunkR * (stump ? 1.05 : 0.8), l.trunkR * 1.2, h),
        color: l.trunk,
        pos: [0, h / 2, 0],
      },
    ];
    if (stump) {
      pieces.push({
        geo: trunkGeo(l.trunkR * 0.9, l.trunkR * 0.9, 0.02),
        color: lighten(l.trunk, 1.5),
        pos: [0, h + 0.005, 0],
      });
    } else pieces.push(...l.canopy(l.leaf));
    g = merge(pieces.map((p, i) => ({ ...p, cell: i === 0 || stump ? 'bark' : 'leaf' })));
    treeCache.set(key, g);
  }
  return g;
}

const rockCache = new Map<string, THREE.BufferGeometry>();
onSharedReset(() => clearDisposableMap(rockCache));
function rockGeometry(look: string, rubble: boolean): THREE.BufferGeometry {
  const key = `${look}${rubble ? ':rubble' : ''}`;
  let g = rockCache.get(key);
  if (!g) {
    const l = ROCK_LOOKS[look as keyof typeof ROCK_LOOKS] ?? ROCK_LOOKS.copper_rock;
    const grey = lighten(l.stone, 0.9);
    const pieces: Piece[] = rubble
      ? [
          { geo: dodeca(0.38), color: grey, pos: [0, 0.07, 0], scale: [1.2, 0.25, 1] },
          {
            geo: dodeca(0.2),
            color: lighten(grey, 0.85),
            pos: [0.4, 0.04, 0.15],
            scale: [1, 0.3, 1],
          },
          {
            geo: dodeca(0.16),
            color: lighten(grey, 1.1),
            pos: [-0.35, 0.04, -0.2],
            scale: [1, 0.3, 1],
          },
        ]
      : [
          { geo: dodeca(0.62), color: l.stone, pos: [0, 0.4, 0], scale: [1.1, 0.8, 1], rotY: 0.4 },
          {
            geo: dodeca(0.34),
            color: lighten(l.stone, 1.12),
            pos: [0.5, 0.22, 0.25],
            scale: [1, 0.8, 1],
          },
          { geo: dodeca(0.17), color: l.ore, pos: [0.15, 0.62, 0.45] },
          { geo: dodeca(0.14), color: l.ore, pos: [-0.5, 0.45, 0.2] },
          { geo: dodeca(0.12), color: l.ore, pos: [0.45, 0.5, -0.35] },
          { geo: dodeca(0.08), color: l.accent, pos: [-0.1, 0.8, -0.1] },
        ];
    g = merge(pieces.map((p) => ({ ...p, cell: 'rock' })));
    rockCache.set(key, g);
  }
  return g;
}

/** Shared painted material for every merged prop, tree, rock and building wall (object atlas). */
export function vertexMat(): THREE.Material {
  return sharedAtlasMaterial('object', true);
}

const RING = trackShared(new THREE.RingGeometry(0.8, 1, 24).rotateX(-Math.PI / 2));
const RING_RADII = [0.28, 0.28, 0.28];
const SPOT_COLORS: Record<string, number> = { net_spot: 0xeaf6ff, bait_spot: 0xcfe8ff };

export interface NodeHandle3d {
  readonly group: THREE.Group;
  readonly kind: NodeKind3d;
  readonly look: string;
  state: NodeState3d;
  /** Ripple rings (fishing spots only). */
  rings: THREE.Mesh[];
}

/** Build a node. Position is set by the caller (tile + 0.5). */
export function buildNode(id: string, kind: NodeKind3d, look?: string): NodeHandle3d {
  const group = new THREE.Group();
  group.userData.pickId = id;
  const rings: THREE.Mesh[] = [];
  let resolved = look ?? '';
  if (kind === 'tree') {
    resolved = look && TREE_LOOKS[look] ? look : DEFAULT_TREE;
    group.add(new THREE.Mesh(treeGeometry(resolved, false), vertexMat()));
    group.rotation.y = hash01(id, 1) * Math.PI * 2;
    group.scale.setScalar(0.9 + hash01(id, 2) * 0.25);
  } else if (kind === 'rock') {
    resolved = look && look in ROCK_LOOKS ? look : 'copper_rock';
    group.add(new THREE.Mesh(rockGeometry(resolved, false), vertexMat()));
    group.rotation.y = hash01(id, 1) * Math.PI * 2;
    group.scale.set(
      0.9 + hash01(id, 2) * 0.25,
      0.85 + hash01(id, 3) * 0.3,
      0.9 + hash01(id, 4) * 0.25,
    );
  } else {
    resolved = look && look in SPOT_COLORS ? look : 'net_spot';
    const color = SPOT_COLORS[resolved]!;
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(
        RING,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          fog: true,
        }),
      );
      m.position.y = WATER_SURFACE_Y + 0.02 + i * 0.001;
      group.add(m);
      rings.push(m);
    }
    group.rotation.y = hash01(id, 1) * Math.PI * 2;
    group.userData.phase = hash01(id, 5);
    animateSpot(rings, group.userData.phase as number, 0);
  }
  return { group, kind, look: resolved, state: 'idle', rings };
}

/** Swap to the stump / rubble mesh, or hide a spot. */
export function applyNodeState(n: NodeHandle3d, state: NodeState3d): void {
  n.state = state;
  const dep = state === 'depleted';
  if (n.kind === 'tree') (n.group.children[0] as THREE.Mesh).geometry = treeGeometry(n.look, dep);
  else if (n.kind === 'rock')
    (n.group.children[0] as THREE.Mesh).geometry = rockGeometry(n.look, dep);
  else n.group.visible = !dep;
}

/** Expanding, fading ripple rings; tSec is accumulated render time. */
export function animateSpot(rings: THREE.Mesh[], phase: number, tSec: number): void {
  for (let i = 0; i < rings.length; i++) {
    const f = (tSec * 0.45 + phase + i / rings.length) % 1;
    const r = RING_RADII[i]! + f * 0.6;
    rings[i]!.scale.set(r / 0.9, 1, r / 0.9);
    (rings[i]!.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - f);
  }
}

/** Release the shared geometry/material caches (world dispose); they rebuild lazily on next use. */
export function disposeNodeCaches(): void {
  clearDisposableMap(treeCache);
  clearDisposableMap(rockCache);
}

export function disposeNode(n: NodeHandle3d): void {
  for (const r of n.rings) (r.material as THREE.Material).dispose();
}
