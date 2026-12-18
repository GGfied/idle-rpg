import * as THREE from 'three';
import { itemSvgUrl } from '@render/itemIcons';
import { PILE_OFFSETS } from '@render/groundItemModel';
import { bridgeDeckRect, bridgeRunsAlongY, bridgeSides } from '@render/bridge';
import type { TileSource } from '@render/tilemap';
import { tileNoise } from '@render/palette';
import { hash01, lighten, merge, vertexMat, type Piece } from './nodes3d';

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, n = 8) => new THREE.CylinderGeometry(rt, rb, h, n);
const dodeca = (r: number) => new THREE.DodecahedronGeometry(r, 0);

/** Invisible tap proxy shared by small pickables (raycast still hits it, the renderer skips it). */
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });
const hitGeo = (r: number, h: number) => cyl(r, r, h, 8);
const HIT_SMALL = hitGeo(0.38, 0.5);
export function hitProxy(): THREE.Mesh {
  const m = new THREE.Mesh(HIT_SMALL, HIT_MAT);
  m.position.y = 0.25;
  m.name = 'hit';
  return m;
}

const STONE = 0x8d8d92;
const WOOD = 0x7a5530;
const GOLD = 0xd9b340;
const IRON = 0x4a4d55;

const FACILITY_PIECES: Record<string, Piece[]> = {
  bank_chest: [
    { geo: box(0.8, 0.45, 0.55), color: WOOD, pos: [0, 0.225, 0] },
    {
      geo: cyl(0.275, 0.275, 0.8, 8).rotateZ(Math.PI / 2),
      color: lighten(WOOD, 1.15),
      pos: [0, 0.46, 0],
    },
    { geo: box(0.1, 0.5, 0.58), color: GOLD, pos: [0, 0.25, 0] },
    { geo: box(0.1, 0.12, 0.06), color: GOLD, pos: [0, 0.35, 0.3] },
  ],
  deposit_chest: [
    { geo: box(0.75, 0.5, 0.55), color: 0x4f6f8f, pos: [0, 0.25, 0] },
    { geo: box(0.8, 0.08, 0.6), color: IRON, pos: [0, 0.54, 0] },
    { geo: box(0.3, 0.04, 0.08), color: 0x14181c, pos: [0, 0.59, 0] },
  ],
  bank_booth: [
    { geo: box(0.95, 0.75, 0.4), color: 0xb8a67a, pos: [0, 0.375, 0.1] },
    { geo: box(1, 0.08, 0.5), color: GOLD, pos: [0, 0.79, 0.1] },
    { geo: box(0.95, 0.9, 0.1), color: lighten(WOOD, 0.85), pos: [0, 0.45, -0.35] },
    { geo: box(0.3, 0.3, 0.04), color: 0x2c6e8a, pos: [0, 0.95, -0.3] },
  ],
  furnace: [
    { geo: box(0.85, 0.9, 0.8), color: STONE, pos: [0, 0.45, 0] },
    { geo: box(0.4, 0.35, 0.1), color: 0x1a1210, pos: [0, 0.3, 0.4] },
    { geo: box(0.3, 0.12, 0.05), color: 0xff7a1c, pos: [0, 0.18, 0.43] },
    { geo: cyl(0.16, 0.2, 0.55), color: lighten(STONE, 0.8), pos: [0.2, 1.15, -0.1] },
  ],
  range: [
    { geo: box(0.9, 0.55, 0.65), color: 0x3b3d44, pos: [0, 0.275, 0] },
    { geo: box(0.95, 0.06, 0.7), color: IRON, pos: [0, 0.58, 0] },
    { geo: box(0.3, 0.2, 0.06), color: 0xff7a1c, pos: [-0.2, 0.25, 0.34] },
    { geo: cyl(0.08, 0.08, 0.6), color: IRON, pos: [0.3, 0.9, -0.2] },
  ],
  anvil: [
    { geo: box(0.4, 0.3, 0.35), color: 0x6a5a48, pos: [0, 0.15, 0] },
    { geo: box(0.2, 0.2, 0.2), color: IRON, pos: [0, 0.4, 0] },
    { geo: box(0.7, 0.16, 0.3), color: lighten(IRON, 1.2), pos: [0, 0.58, 0] },
    {
      geo: new THREE.ConeGeometry(0.14, 0.3, 6).rotateZ(-Math.PI / 2),
      color: lighten(IRON, 1.2),
      pos: [0.5, 0.58, 0],
    },
  ],
  altar: [
    { geo: box(1, 0.2, 0.7), color: lighten(STONE, 1.1), pos: [0, 0.1, 0] },
    { geo: box(0.8, 0.5, 0.5), color: lighten(STONE, 1.25), pos: [0, 0.45, 0] },
    { geo: box(0.7, 0.05, 0.55), color: 0x7a2fa8, pos: [0, 0.72, 0] },
    { geo: cyl(0.04, 0.04, 0.25), color: 0xf4efe0, pos: [-0.28, 0.85, 0] },
    { geo: cyl(0.04, 0.04, 0.25), color: 0xf4efe0, pos: [0.28, 0.85, 0] },
  ],
  crate: [
    { geo: box(0.7, 0.7, 0.7), color: 0x9a7444, pos: [0, 0.35, 0] },
    { geo: box(0.74, 0.08, 0.74), color: WOOD, pos: [0, 0.1, 0] },
    { geo: box(0.74, 0.08, 0.74), color: WOOD, pos: [0, 0.6, 0] },
  ],
};
export const FACILITY_KINDS = Object.keys(FACILITY_PIECES).filter((k) => k !== 'crate');

const facilityGeo = new Map<string, THREE.BufferGeometry>();
export function facilityKey(kind: string): string {
  return kind in FACILITY_PIECES ? kind : 'crate';
}
export function buildFacility(id: string, kind: string): THREE.Group {
  const key = facilityKey(kind);
  let g = facilityGeo.get(key);
  if (!g) facilityGeo.set(key, (g = merge(FACILITY_PIECES[key]!)));
  const group = new THREE.Group();
  group.userData.pickId = id;
  group.userData.kind = key;
  group.add(new THREE.Mesh(g, vertexMat()));
  return group;
}

// ---- ground items ----

const FALLBACK_HUES = 12;
const colorCache = new Map<string, number>();
const luma = (c: number) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;

/** The item's body colour: the most common non-outline fill of its 2D icon SVG (data: URLs), else a stable hue. */
export function itemColor(itemId: string): number {
  let c = colorCache.get(itemId);
  if (c !== undefined) return c;
  const url = itemSvgUrl(itemId);
  if (url?.startsWith('data:')) {
    let svg = '';
    try {
      svg = decodeURIComponent(url.slice(url.indexOf(',') + 1));
    } catch {
      svg = '';
    }
    const counts = new Map<number, number>();
    for (const m of svg.matchAll(/fill=["']#([0-9a-fA-F]{6})["']/g)) {
      const v = parseInt(m[1]!, 16);
      if (luma(v) > 60) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    let best = -1;
    for (const [v, n] of counts) if (n > (counts.get(best) ?? 0)) best = v;
    if (best >= 0) c = best;
  }
  if (c === undefined)
    c = new THREE.Color()
      .setHSL(Math.floor(hash01(itemId, 9) * FALLBACK_HUES) / FALLBACK_HUES, 0.5, 0.5)
      .getHex();
  colorCache.set(itemId, c);
  return c;
}

const pileGeo = new Map<string, THREE.BufferGeometry>();
export function pileGeometry(color: number, stack: boolean): THREE.BufferGeometry {
  const key = `${color}:${stack}`;
  let g = pileGeo.get(key);
  if (!g) {
    const pieces: Piece[] = [
      { geo: dodeca(0.13), color, pos: [0, 0.09, 0], scale: [1.2, 0.8, 1.2] },
      { geo: box(0.1, 0.1, 0.1), color: lighten(color, 1.25), pos: [0.05, 0.2, 0.02] },
    ];
    if (stack)
      pieces.push({ geo: dodeca(0.1), color: lighten(color, 0.8), pos: [-0.14, 0.07, 0.08] });
    pileGeo.set(key, (g = merge(pieces)));
  }
  return g;
}

export interface GroundItem3d {
  id: string;
  itemId: string;
  x: number;
  y: number;
  count: number;
}

/** World-space offset of pile slot `slot` from the tile centre (the 2D PILE_OFFSETS, px -> tiles). */
export function pileOffset(slot: number): { x: number; z: number } {
  const o = PILE_OFFSETS[slot % PILE_OFFSETS.length]!;
  // iso px (sx, sy) -> tile offsets: tx = sx/64 + sy/32, ty = sy/32 - sx/64.
  return { x: o.x / 64 + o.y / 32, z: o.y / 32 - o.x / 64 };
}

export function buildPile(g: GroundItem3d, slot: number): THREE.Group {
  const group = new THREE.Group();
  group.userData.pickId = g.id;
  group.userData.key = `${g.itemId}|${g.x}|${g.y}|${slot}|${g.count > 1}`;
  const off = pileOffset(slot);
  group.position.set(g.x + 0.5 + off.x, 0, g.y + 0.5 + off.z);
  group.rotation.y = hash01(g.id, 3) * Math.PI * 2;
  group.add(new THREE.Mesh(pileGeometry(itemColor(g.itemId), g.count > 1), vertexMat()));
  group.add(hitProxy());
  return group;
}

// ---- bridges ----

const DECK = 0x8a5f33;
const DECK_Y = 0.02;
const PLANKS = 4;

/** One merged mesh of plank decks + rails for every 'bridge' tile (null when there are none). */
export function buildBridges(src: TileSource): THREE.Mesh | null {
  const pieces: Piece[] = [];
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      if (src.kindAt(x, y) !== 'bridge') continue;
      const s = bridgeSides(src.kindAt.bind(src), x, y);
      const r = bridgeDeckRect(s);
      const alongY = bridgeRunsAlongY(s);
      const cx = x + 0.5;
      const cz = y + 0.5;
      const w = r.x1 - r.x0;
      const d = r.y1 - r.y0;
      const mx = (r.x0 + r.x1) / 2;
      const mz = (r.y0 + r.y1) / 2;
      for (let i = 0; i < PLANKS; i++) {
        const f = (i + 0.5) / PLANKS - 0.5;
        const col = lighten(DECK, 0.9 + tileNoise(x * 7 + i, y) * 0.2);
        // Planks lie across the direction of travel.
        pieces.push(
          alongY
            ? {
                geo: box(w, 0.07, d / PLANKS - 0.02),
                color: col,
                pos: [cx + mx, DECK_Y, cz + mz + f * d],
              }
            : {
                geo: box(w / PLANKS - 0.02, 0.07, d),
                color: col,
                pos: [cx + mx + f * w, DECK_Y, cz + mz],
              },
        );
      }
      const rails: [boolean, number, number, boolean][] = [
        [s.xMinus, -0.5 + 0.06, 0, true],
        [s.xPlus, 0.5 - 0.06, 0, true],
        [s.yMinus, 0, -0.5 + 0.06, false],
        [s.yPlus, 0, 0.5 - 0.06, false],
      ];
      for (const [on, ox, oz, vertical] of rails) {
        if (!on) continue;
        pieces.push({
          geo: vertical ? box(0.06, 0.06, 1) : box(1, 0.06, 0.06),
          color: lighten(DECK, 0.75),
          pos: [cx + ox, 0.5, cz + oz],
        });
        for (const e of [-0.45, 0.45])
          pieces.push({
            geo: box(0.08, 0.5, 0.08),
            color: lighten(DECK, 0.6),
            pos: [cx + ox + (vertical ? 0 : e), 0.27, cz + oz + (vertical ? e : 0)],
          });
      }
    }
  }
  if (!pieces.length) return null;
  const m = new THREE.Mesh(merge(pieces.map((p) => ({ ...p, cell: 'wood' }))), vertexMat());
  m.name = 'bridges';
  return m;
}
