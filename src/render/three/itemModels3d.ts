import * as THREE from 'three';
import { BALL, BOX, LIMB, type V3 } from './figure3d';
import { buildWeaponShapes, parseGear, TIER_COLORS } from './gear3d';
import { SPECIAL_CAPES } from '@render/gearParse';
import { trackShared, onSharedReset, clearDisposableMap } from './sharedResources3d';

/**
 * Low-poly 3D models for every item id, baked to inventory icons by the next slice.
 * Pure data + small builders: flat-shaded Lambert, one shared material per colour.
 */

const CONE = trackShared(new THREE.ConeGeometry(0.5, 1, 6));
const ROCK = trackShared(new THREE.IcosahedronGeometry(0.5, 0));

const polys = new Map<string, THREE.BufferGeometry>();
onSharedReset(() => clearDisposableMap(polys));
/** Flat extruded polygon (XY outline, thickness `depth` along z, centred): crisp silhouettes for fins, wings, shards. */
function poly(pts: [number, number][], depth = 0.06): THREE.BufferGeometry {
  const key = `${depth}|${pts.join(';')}`;
  let g = polys.get(key);
  if (!g) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    polys.set(key, g);
  }
  return g;
}
/** Closed blob outline: `n` points of an ellipse with radial wobble. */
function blob(rx: number, ry: number, wob: number[]): [number, number][] {
  return wob.map((w, i) => {
    const a = (i / wob.length) * Math.PI * 2;
    return [Math.cos(a) * rx * w, Math.sin(a) * ry * w];
  });
}

const mats = new Map<number, THREE.MeshLambertMaterial>();
onSharedReset(() => clearDisposableMap(mats));
/** Shared flat-shaded material per colour (all models share these). */
export function itemMat(color: number): THREE.MeshLambertMaterial {
  let m = mats.get(color);
  if (!m) mats.set(color, (m = new THREE.MeshLambertMaterial({ color, flatShading: true })));
  return m;
}

type Part = [geo: THREE.BufferGeometry, color: number, size: V3, pos: V3, rot?: V3];
function add(g: THREE.Object3D, parts: Part[]): void {
  for (const [geo, color, size, pos, rot] of parts) {
    const m = new THREE.Mesh(geo, itemMat(color));
    m.name = 'item';
    m.scale.set(...size);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    g.add(m);
  }
}
const HALF = Math.PI / 2;
const WOOD = 0x855830;
const DARK_WOOD = 0x5e3b1d;
const STEEL_GREY = 0xaab2bb;

function shade(c: number, f: number): number {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((c >> 8) & 255) * f));
  const b = Math.min(255, Math.round((c & 255) * f));
  return (r << 16) | (g << 8) | b;
}

export type ItemSpec =
  | { kind: 'log'; color: number; end: number }
  | { kind: 'ore'; color: number; fleck: number }
  | { kind: 'ash' }
  | { kind: 'bar'; color: number }
  | { kind: 'fish'; color: number; belly: number; slim: number }
  | { kind: 'shrimp'; color: number }
  | { kind: 'meat'; cut: 'drumstick' | 'slab'; color: number; fat: number }
  | {
      kind: 'tool';
      tool: 'axe' | 'pickaxe' | 'hammer' | 'tinderbox' | 'rod' | 'net' | 'bait';
      color: number;
    }
  | { kind: 'bone'; color: number; size: number; pair?: boolean }
  | { kind: 'drop'; drop: string }
  | { kind: 'weapon'; piece: string; color: number }
  | { kind: 'armour'; piece: string; color: number };

const FISH = (color: number, belly = 0xe8d8c8, slim = 0.3): ItemSpec => ({
  kind: 'fish',
  color,
  belly,
  slim,
});
const COOKED = 0xb8803a;
const BURNT = 0x2e2a28;
const TOOLS = { axe: 'axe', pickaxe: 'pickaxe' } as const;

/** Explicit specs; gear ids (`{tier}_{piece}`) are derived via parseGear. */
export const ITEM_SPECS: Record<string, ItemSpec> = {
  logs: { kind: 'log', color: 0x855830, end: 0xcda06a },
  oak_logs: { kind: 'log', color: 0x5e3b1d, end: 0xa87a45 },
  copper_ore: { kind: 'ore', color: 0x8a5a44, fleck: 0xe88a2c },
  tin_ore: { kind: 'ore', color: 0x6a707a, fleck: 0xdfe6ea },
  iron_ore: { kind: 'ore', color: 0x5a4a46, fleck: 0xb8663a },
  coal: { kind: 'ore', color: 0x23252b, fleck: 0x4a4e58 },
  ashes: { kind: 'ash' },
  bronze_bar: { kind: 'bar', color: TIER_COLORS.bronze! },
  iron_bar: { kind: 'bar', color: TIER_COLORS.iron! },
  steel_bar: { kind: 'bar', color: TIER_COLORS.steel! },
  raw_shrimp: { kind: 'shrimp', color: 0xcf8478 },
  shrimps: { kind: 'shrimp', color: COOKED },
  raw_anchovies: FISH(0x8aa0b4, 0xdfe6ea, 0.2),
  anchovies: FISH(COOKED, COOKED, 0.2),
  raw_sardine: FISH(0x9aa4b0, 0xeef2f6, 0.26),
  sardine: FISH(COOKED, COOKED, 0.26),
  raw_herring: FISH(0x5f7388, 0xdfe6ea, 0.3),
  herring: FISH(COOKED, COOKED, 0.3),
  raw_trout: FISH(0x7a8a5a, 0xe8d8a8, 0.34),
  trout: FISH(COOKED, COOKED, 0.34),
  raw_mackerel: FISH(0x3e6a78, 0xcfd8dc, 0.36),
  mackerel: FISH(COOKED, COOKED, 0.36),
  burnt_fish: FISH(BURNT, BURNT, 0.3),
  raw_chicken: { kind: 'meat', cut: 'drumstick', color: 0xe8a898, fat: 0xf4d0c0 },
  cooked_chicken: { kind: 'meat', cut: 'drumstick', color: 0xb8742e, fat: 0xd8a050 },
  raw_beef: { kind: 'meat', cut: 'slab', color: 0xb83a3a, fat: 0xf0d8d0 },
  cooked_beef: { kind: 'meat', cut: 'slab', color: 0x7a4a28, fat: 0xb8844a },
  burnt_meat: { kind: 'meat', cut: 'slab', color: BURNT, fat: 0x14161b },
  bronze_axe: { kind: 'tool', tool: TOOLS.axe, color: TIER_COLORS.bronze! },
  iron_axe: { kind: 'tool', tool: TOOLS.axe, color: TIER_COLORS.iron! },
  bronze_pickaxe: { kind: 'tool', tool: TOOLS.pickaxe, color: TIER_COLORS.bronze! },
  iron_pickaxe: { kind: 'tool', tool: TOOLS.pickaxe, color: TIER_COLORS.iron! },
  steel_pickaxe: { kind: 'tool', tool: TOOLS.pickaxe, color: TIER_COLORS.steel! },
  hammer: { kind: 'tool', tool: 'hammer', color: STEEL_GREY },
  tinderbox: { kind: 'tool', tool: 'tinderbox', color: 0x7e5128 },
  fishing_rod: { kind: 'tool', tool: 'rod', color: 0x93653a },
  small_fishing_net: { kind: 'tool', tool: 'net', color: 0xd9b878 },
  fishing_bait: { kind: 'tool', tool: 'bait', color: 0x6e4a2e },
  bones: { kind: 'bone', color: 0xece4d0, size: 1 },
  big_bones: { kind: 'bone', color: 0xcca874, size: 1.4 },
  wolf_bones: { kind: 'bone', color: 0xb4bdc6, size: 1, pair: true },
  bone_fragment: { kind: 'drop', drop: 'bone_fragment' },
  feather: { kind: 'drop', drop: 'feather' },
  cowhide: { kind: 'drop', drop: 'cowhide' },
  rat_tail: { kind: 'drop', drop: 'rat_tail' },
  spider_silk: { kind: 'drop', drop: 'spider_silk' },
  bat_wing: { kind: 'drop', drop: 'bat_wing' },
  boar_tusk: { kind: 'drop', drop: 'boar_tusk' },
  wolf_pelt: { kind: 'drop', drop: 'wolf_pelt' },
  bandit_bandana: { kind: 'drop', drop: 'bandit_bandana' },
  goblin_charm: { kind: 'drop', drop: 'goblin_charm' },
  wayfarers_cape: { kind: 'armour', piece: 'cape', color: SPECIAL_CAPES.wayfarers_cape!.color },
};

/** Ids that intentionally have no 3D model (keep the SVG icon). Empty: all items are modelled. */
export const ITEM_MODEL_FALLBACK: Record<string, string> = {};

function specFor(id: string): ItemSpec | null {
  const s = Object.hasOwn(ITEM_SPECS, id) ? ITEM_SPECS[id]! : null;
  if (s) return s;
  const gear = parseGear(id);
  if (!gear) return null;
  return gear.slot === 'weapon'
    ? { kind: 'weapon', piece: gear.piece, color: gear.color }
    : { kind: 'armour', piece: gear.piece, color: gear.color };
}

/** True when `id` has a 3D model (explicit spec or `{tier}_{piece}` gear). */
export function hasItemModel(id: string): boolean {
  return specFor(id) !== null;
}

function logModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'log' }>): void {
  const r = s.color === 0x5e3b1d ? 0.22 : 0.19;
  const rows: [number, number][] = [
    [-r, 0],
    [r, 0],
    [0, r * 1.75],
  ];
  for (const [z, y] of rows)
    add(g, [
      [LIMB, s.color, [r * 2, 1, r * 2], [0, y, z], [0, 0, HALF]],
      [LIMB, s.end, [r * 1.8, 0.04, r * 1.8], [0.5, y, z], [0, 0, HALF]],
      [LIMB, s.end, [r * 1.8, 0.04, r * 1.8], [-0.5, y, z], [0, 0, HALF]],
      [LIMB, shade(s.end, 0.78), [r * 1.1, 0.05, r * 1.1], [0.5, y, z], [0, 0, HALF]],
      [LIMB, shade(s.end, 0.62), [r * 0.4, 0.06, r * 0.4], [0.5, y, z], [0, 0, HALF]],
      [BOX, shade(s.color, 0.7), [0.04, r * 0.5, 0.04], [0.1, y + r * 0.95, z]],
      [BOX, shade(s.color, 1.2), [0.3, 0.03, 0.03], [-0.15, y + r * 0.7, z + r * 0.6]],
    ]);
  if (s.color === 0x5e3b1d)
    add(g, [
      [BALL, 0x4f9a3a, [0.22, 0.05, 0.14], [0.2, r * 2.55, 0.0], [0, 0.4, 0.2]],
      [BALL, 0x6dbb4c, [0.18, 0.05, 0.12], [0.35, r * 2.5, 0.08], [0, -0.5, -0.1]],
    ]);
}

function oreModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'ore' }>): void {
  if (s.color === 0x23252b) {
    // coal: glossy black lumps with pale facet glints
    const lump = (c: number, sz: V3, p: V3, r: V3): Part => [ROCK, c, sz, p, r];
    add(g, [
      lump(0x1a1b20, [0.7, 0.55, 0.62], [0, 0, 0], [0.3, 0.5, 0.1]),
      lump(0x24262d, [0.5, 0.42, 0.46], [-0.3, -0.02, 0.18], [0.1, 1, 0.3]),
      lump(0x15161a, [0.46, 0.4, 0.44], [0.3, -0.04, 0.1], [0.6, 0.2, 0.5]),
      lump(0x1f2026, [0.4, 0.36, 0.4], [0.05, 0.3, -0.1], [0.2, 0.7, 0.4]),
      [BOX, 0x7d8696, [0.16, 0.03, 0.12], [0.05, 0.36, 0.12], [0.2, 0.5, -0.2]],
      [BOX, 0x6a7384, [0.12, 0.03, 0.1], [-0.3, 0.17, 0.3], [0.5, 0.2, 0.1]],
      [BOX, 0x7d8696, [0.1, 0.03, 0.12], [0.35, 0.14, 0.3], [0.1, 0.9, 0.4]],
    ]);
    return;
  }
  add(g, [
    [ROCK, s.color, [0.95, 0.66, 0.82], [0, 0, 0], [0.2, 0.6, 0.1]],
    [ROCK, shade(s.color, 1.2), [0.55, 0.42, 0.5], [-0.3, 0.12, 0.1], [0.5, 0.2, 0.4]],
    [ROCK, shade(s.color, 0.8), [0.45, 0.34, 0.42], [0.36, -0.08, -0.1], [0.1, 0.9, 0.3]],
  ]);
  const bright = shade(s.fleck, 1.12);
  const patches: [V3, number][] = [
    [[0.2, 0.3, 0.22], 0.26],
    [[-0.28, 0.32, 0.2], 0.2],
    [[0.42, 0.08, 0.3], 0.22],
    [[0.02, 0.0, 0.46], 0.24],
    [[-0.34, 0.08, 0.4], 0.16],
    [[0.3, 0.26, -0.05], 0.16],
  ];
  for (const [p, k] of patches) {
    add(g, [
      [ROCK, bright, [k, k * 0.8, k], p, [0.4, 0.7, 0.2]],
      [
        BOX,
        shade(s.fleck, 1.5),
        [k * 0.35, k * 0.1, k * 0.35],
        [p[0] - k * 0.1, p[1] + k * 0.35, p[2] + k * 0.1],
      ],
    ]);
  }
}

function barModel(g: THREE.Group, c: number): void {
  add(g, [
    [BOX, shade(c, 0.8), [0.9, 0.22, 0.45], [0, 0, 0]],
    [BOX, c, [0.78, 0.14, 0.33], [0, 0.17, 0]],
    [BOX, shade(c, 1.3), [0.66, 0.04, 0.12], [0, 0.26, -0.05]],
  ]);
}

function fishModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'fish' }>): void {
  const h = s.slim * 1.5;
  const dark = shade(s.color, 0.68);
  add(g, [
    [BALL, s.color, [1.0, h, 0.3], [0.05, 0, 0]],
    [BALL, s.belly, [0.86, h * 0.5, 0.31], [0.07, -h * 0.28, 0.01]],
    // tail with fork, dorsal and anal fins
    [
      poly(
        [
          [0, 0],
          [-0.3, 0.26],
          [-0.2, 0],
          [-0.3, -0.26],
        ],
        0.05,
      ),
      dark,
      [1, 1, 1],
      [-0.42, 0, 0],
    ],
    [
      poly(
        [
          [-0.2, 0],
          [0.12, 0],
          [-0.1, 0.22],
        ],
        0.05,
      ),
      dark,
      [1, 1, 1],
      [0.05, h * 0.42, 0],
    ],
    [
      poly(
        [
          [-0.1, 0],
          [0.1, 0],
          [-0.04, -0.16],
        ],
        0.05,
      ),
      dark,
      [1, 1, 1],
      [-0.08, -h * 0.42, 0],
    ],
    // lateral stripe, gill line, eye (white + pupil) on the viewer-facing side
    [BOX, dark, [0.55, 0.025, 0.02], [-0.02, 0.0, 0.15]],
    [BOX, dark, [0.025, h * 0.55, 0.02], [0.28, 0, 0.15]],
    [BALL, 0xf4f4ee, [0.12, 0.12, 0.08], [0.4, h * 0.12, 0.14]],
    [BALL, 0x0c1218, [0.07, 0.07, 0.06], [0.42, h * 0.12, 0.18]],
  ]);
}

function shrimpModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'shrimp' }>): void {
  const c = s.color;
  const dark = shade(c, 0.72);
  const N = 8;
  const at = (i: number): [number, number, number] => {
    const th = -0.15 * Math.PI + i * 0.19 * Math.PI;
    const rad = 0.44 - i * 0.03;
    return [Math.cos(th) * rad, Math.sin(th) * rad - 0.05, th];
  };
  // curled body: segments along a spiral, head at the right, tail tucking under
  for (let i = 0; i < N; i++) {
    const [x, y, th] = at(i);
    const k = 0.3 - i * 0.016;
    add(g, [
      [BALL, i % 2 ? shade(c, 0.9) : c, [k, k * 0.95, 0.26], [x, y, 0]],
      [BOX, dark, [0.02, k * 0.85, 0.27], [x - 0.02, y, 0], [0, 0, th]],
    ]);
  }
  const [lx, ly, lth] = at(N - 1);
  const tx = -Math.sin(lth);
  const ty = Math.cos(lth);
  add(g, [
    [BALL, shade(c, 1.05), [0.34, 0.3, 0.3], [0.44, -0.12, 0]],
    [
      poly(
        [
          [0, 0],
          [-0.2, 0.14],
          [-0.26, 0],
          [-0.2, -0.14],
        ],
        0.05,
      ),
      dark,
      [1, 1, 1],
      [lx + tx * 0.08, ly + ty * 0.08, 0],
      [0, 0, Math.atan2(ty, tx) + Math.PI],
    ],
    [LIMB, shade(c, 1.15), [0.02, 0.6, 0.02], [0.68, 0.1, 0], [0, 0, -1.1]],
    [LIMB, shade(c, 1.15), [0.02, 0.5, 0.02], [0.62, 0.16, 0], [0, 0, -0.7]],
    [BALL, 0xf4f4ee, [0.1, 0.1, 0.08], [0.52, -0.04, 0.12]],
    [BALL, 0x0c1218, [0.06, 0.06, 0.06], [0.54, -0.04, 0.16]],
  ]);
  for (const [x, y, r] of [
    [0.3, -0.34, 0.2],
    [0.14, -0.22, 0.1],
    [-0.06, -0.16, 0.0],
    [-0.24, -0.1, -0.1],
  ])
    add(g, [[LIMB, dark, [0.025, 0.2, 0.025], [x!, y!, 0], [0, 0, r!]]]);
}

function meatModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'meat' }>): void {
  const skin = shade(s.color, 0.78);
  if (s.cut === 'drumstick') {
    add(g, [
      [BALL, s.color, [0.78, 0.62, 0.5], [0.12, 0.1, 0]],
      [BALL, s.fat, [0.4, 0.26, 0.2], [0.18, 0.26, 0.2], [0, 0, 0.3]],
      [BALL, skin, [0.6, 0.18, 0.46], [0.08, -0.14, 0.02], [0, 0, 0.1]],
      [CONE, s.color, [0.4, 0.4, 0.34], [-0.22, -0.02, 0], [0, 0, HALF]],
      [LIMB, 0xf0e8d4, [0.12, 0.5, 0.12], [-0.5, -0.04, 0], [0, 0, HALF]],
      [BALL, 0xf0e8d4, [0.2, 0.2, 0.2], [-0.78, 0.05, 0]],
      [BALL, 0xf0e8d4, [0.2, 0.2, 0.2], [-0.76, -0.1, 0]],
    ]);
    return;
  }
  // steak lying flat: rounded cut with a fat rim, marbling and a bone (or grill marks when cooked)
  const out = blob(0.46, 0.34, [1, 0.96, 1.02, 0.92, 1, 1.04, 0.95, 1, 0.97, 1.03, 0.94, 1.0]);
  const lie: V3 = [-HALF, 0, 0];
  add(g, [
    [poly(out, 0.12), s.fat, [1.1, 1.1, 1], [0, 0, 0], lie],
    [poly(out, 0.14), s.color, [0.94, 0.9, 1], [0, 0.015, 0], lie],
    [BOX, shade(s.fat, 0.95), [0.3, 0.02, 0.04], [-0.1, 0.09, 0.05], [0, 0.5, 0]],
    [BOX, shade(s.fat, 0.95), [0.22, 0.02, 0.04], [0.15, 0.09, -0.08], [0, -0.4, 0]],
    [BOX, 0xf0e8d4, [0.08, 0.05, 0.2], [0.3, 0.1, 0.0]],
    [BALL, 0xf0e8d4, [0.12, 0.08, 0.12], [0.3, 0.1, 0.12]],
  ]);
}

function toolModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'tool' }>): void {
  const c = s.color;
  switch (s.tool) {
    case 'axe':
      add(g, [
        [BOX, WOOD, [0.07, 0.9, 0.07], [0, 0, 0]],
        [BOX, c, [0.07, 0.36, 0.42], [0, 0.3, 0.2]],
        [BOX, shade(c, 1.25), [0.08, 0.36, 0.06], [0, 0.3, 0.4]],
      ]);
      break;
    case 'pickaxe':
      add(g, [
        [BOX, WOOD, [0.07, 0.9, 0.07], [0, 0, 0]],
        [BOX, c, [0.07, 0.07, 0.7], [0, 0.4, 0]],
        [BOX, shade(c, 1.2), [0.08, 0.08, 0.14], [0, 0.34, 0.37], [0.5, 0, 0]],
        [BOX, shade(c, 1.2), [0.08, 0.08, 0.14], [0, 0.34, -0.37], [-0.5, 0, 0]],
      ]);
      break;
    case 'hammer':
      add(g, [
        [BOX, WOOD, [0.07, 0.8, 0.07], [0, -0.05, 0]],
        [BOX, c, [0.4, 0.22, 0.22], [0, 0.4, 0]],
        [BOX, shade(c, 0.7), [0.44, 0.08, 0.26], [0, 0.4, 0]],
      ]);
      break;
    case 'tinderbox':
      add(g, [
        [BOX, c, [0.7, 0.35, 0.5], [0, 0, 0]],
        [BOX, shade(c, 1.25), [0.74, 0.08, 0.54], [0, 0.2, 0]],
        [BOX, 0xc9a23a, [0.1, 0.1, 0.06], [0, 0.02, 0.27]],
        [BOX, 0xd8662a, [0.08, 0.14, 0.08], [0.2, 0.3, 0.1], [0, 0.4, 0.3]],
      ]);
      break;
    case 'rod':
      add(g, [
        [LIMB, c, [0.05, 1.1, 0.05], [0, 0, 0], [0, 0, -0.35]],
        [BOX, 0x2c2c34, [0.14, 0.14, 0.14], [-0.12, -0.3, 0]],
        [LIMB, 0xdfe6ea, [0.012, 0.4, 0.012], [0.28, 0.3, 0], [0, 0, -0.1]],
        [BOX, 0xe23b3b, [0.08, 0.08, 0.08], [0.3, 0.02, 0]],
      ]);
      break;
    case 'net':
      add(g, [
        [LIMB, DARK_WOOD, [0.05, 0.9, 0.05], [0, -0.15, 0]],
        [LIMB, c, [0.6, 0.04, 0.6], [0, 0.4, 0]],
        [BALL, shade(c, 0.8), [0.55, 0.3, 0.55], [0, 0.3, 0]],
      ]);
      break;
    case 'bait':
      add(g, [
        [BOX, 0x4a2f1c, [0.5, 0.2, 0.4], [0, -0.1, 0]],
        [LIMB, 0xb8605e, [0.07, 0.4, 0.07], [0, 0.05, 0.05], [0, 0, 1.2]],
        [LIMB, 0xe08a80, [0.07, 0.3, 0.07], [0.05, 0.08, -0.05], [0, 0.4, -0.8]],
      ]);
      break;
  }
}

function boneAt(g: THREE.Group, c: number, len: number, th: number, pos: V3, rz: number): void {
  const e = len / 2;
  const ux = Math.cos(rz);
  const uy = Math.sin(rz);
  const k = th * 1.05;
  add(g, [[LIMB, c, [th, len, th * 0.9], pos, [0, 0, rz - HALF]]]);
  for (const sgn of [1, -1])
    for (const side of [1, -1])
      add(g, [
        [
          BALL,
          side > 0 ? c : shade(c, 0.88),
          [th * 1.7, th * 1.7, th * 1.5],
          [pos[0] + sgn * ux * e - side * uy * k, pos[1] + sgn * uy * e + side * ux * k, pos[2]],
        ],
      ]);
}

function boneModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'bone' }>): void {
  const l = 0.95 * s.size;
  const t = 0.15 * s.size;
  if (s.pair) {
    boneAt(g, s.color, l, t, [0, 0, 0], 0.7);
    boneAt(g, shade(s.color, 0.85), l, t, [0, 0, 0.06], -0.7);
  } else boneAt(g, s.color, l, t, [0, 0, 0], 0.62);
}

function dropModel(g: THREE.Group, d: string): void {
  switch (d) {
    case 'bone_fragment':
      add(g, [
        [
          poly(
            [
              [0, 0],
              [0.5, 0.12],
              [0.42, 0.26],
              [0.1, 0.3],
              [-0.06, 0.18],
            ],
            0.12,
          ),
          0xf0e6c8,
          [1, 1, 1],
          [-0.45, -0.05, 0],
          [0, 0, 0.5],
        ],
        [
          poly(
            [
              [0, 0],
              [0.12, 0.34],
              [0.3, 0.46],
              [0.36, 0.2],
              [0.26, 0.04],
            ],
            0.1,
          ),
          0xd2c29a,
          [1, 1, 1],
          [0.0, -0.28, 0.05],
          [0, 0, -0.3],
        ],
        [
          poly(
            [
              [0, 0],
              [0.16, 0.04],
              [0.1, 0.16],
            ],
            0.08,
          ),
          0xb8a67c,
          [1, 1, 1],
          [0.12, 0.12, 0.08],
          [0, 0, 0.6],
        ],
        [BOX, 0xfffaea, [0.3, 0.02, 0.03], [-0.22, 0.1, 0.1], [0, 0, 0.5]],
      ]);
      break;
    case 'feather':
      add(g, [
        [LIMB, 0xc4d2de, [0.02, 0.9, 0.02], [0, 0, 0]],
        [BALL, 0xeef3f7, [0.28, 0.7, 0.04], [0, 0.1, 0]],
        [BALL, 0x8aa0b4, [0.1, 0.3, 0.05], [0, 0.3, 0.01]],
      ]);
      break;
    case 'cowhide':
      add(g, [
        [BOX, 0xe8e2d6, [0.85, 0.05, 0.65], [0, 0, 0]],
        [BOX, 0x2a221c, [0.3, 0.06, 0.25], [-0.15, 0.01, 0.08]],
        [BOX, 0x2a221c, [0.2, 0.06, 0.18], [0.22, 0.01, -0.15]],
        [BOX, 0xb8aea0, [0.2, 0.05, 0.2], [0.45, 0, 0.3], [0, 0.6, 0]],
      ]);
      break;
    case 'rat_tail':
      for (let i = 0; i < 6; i++)
        add(g, [
          [
            BALL,
            i % 2 ? 0xa87c7c : 0xd0a4a0,
            [0.2 - i * 0.02, 0.2 - i * 0.02, 0.2 - i * 0.02],
            [i * 0.15 - 0.4, Math.sin(i * 0.9) * 0.18, 0],
          ],
        ]);
      break;
    case 'spider_silk':
      add(g, [
        [LIMB, 0xb8aea0, [0.5, 0.08, 0.5], [0, -0.22, 0]],
        [LIMB, 0xb8aea0, [0.5, 0.08, 0.5], [0, 0.22, 0]],
        [LIMB, 0xfaf6ee, [0.38, 0.4, 0.38], [0, 0, 0]],
        [BALL, 0xeef2f6, [0.3, 0.2, 0.3], [0.3, -0.15, 0.2]],
      ]);
      break;
    case 'bat_wing':
      add(g, [
        [
          poly(
            [
              [-0.42, 0.1],
              [-0.1, 0.34],
              [0.2, 0.4],
              [0.5, 0.3],
              [0.3, 0.1],
              [0.5, -0.06],
              [0.28, -0.1],
              [0.38, -0.3],
              [0.0, -0.14],
              [-0.42, -0.08],
            ],
            0.05,
          ),
          0x6a3f8c,
          [1, 1, 1],
          [0, 0, 0],
        ],
        [
          poly(
            [
              [-0.4, 0.06],
              [0.0, 0.2],
              [0.26, 0.1],
              [0.0, -0.08],
              [-0.4, -0.06],
            ],
            0.06,
          ),
          0x8a5aae,
          [1, 1, 1],
          [0, 0, 0.01],
        ],
        [LIMB, 0x3a2150, [0.04, 0.95, 0.04], [0.04, 0.22, 0.04], [0, 0, 1.1]],
        [LIMB, 0x3a2150, [0.035, 0.6, 0.035], [0.15, 0.1, 0.04], [0, 0, 1.45]],
        [LIMB, 0x3a2150, [0.035, 0.6, 0.035], [0.12, -0.08, 0.04], [0, 0, 1.9]],
        [LIMB, 0x3a2150, [0.04, 0.4, 0.04], [-0.3, 0.02, 0.04], [0, 0, HALF]],
        [BALL, 0xd8c8e8, [0.07, 0.07, 0.07], [-0.44, 0.02, 0.05]],
      ]);
      break;
    case 'boar_tusk':
      add(g, [
        [CONE, 0xece0bc, [0.24, 0.75, 0.24], [0, 0, 0], [0, 0, 0.35]],
        [CONE, 0xc2b088, [0.14, 0.3, 0.14], [-0.16, -0.28, 0], [0, 0, 0.8]],
      ]);
      break;
    case 'wolf_pelt':
      add(g, [
        [BOX, 0x6a707a, [0.85, 0.07, 0.6], [0, 0, 0]],
        [BOX, 0x98a0aa, [0.5, 0.08, 0.3], [0.05, 0.02, 0]],
        [BALL, 0x6a707a, [0.3, 0.12, 0.3], [0.5, 0.03, 0]],
        [CONE, 0x3c4048, [0.08, 0.12, 0.08], [0.55, 0.12, 0.1]],
        [CONE, 0x3c4048, [0.08, 0.12, 0.08], [0.55, 0.12, -0.1]],
      ]);
      break;
    case 'bandit_bandana':
      add(g, [
        [BOX, 0xc0302a, [0.8, 0.45, 0.06], [0, 0, 0], [0, 0, 0.2]],
        [BOX, 0x8a1c18, [0.85, 0.08, 0.1], [0, 0.22, 0]],
        [BALL, 0x8a1c18, [0.2, 0.2, 0.14], [0.4, -0.05, 0]],
        [BOX, 0xf4ecd8, [0.1, 0.1, 0.02], [0, 0, 0.04]],
      ]);
      break;
    case 'goblin_charm':
      add(g, [
        [LIMB, 0xb8905a, [0.5, 0.04, 0.5], [0, 0.35, 0], [HALF, 0, 0]],
        [BALL, 0x58b840, [0.4, 0.4, 0.2], [0, -0.05, 0]],
        [BALL, 0xb0ec80, [0.18, 0.18, 0.1], [-0.05, 0.02, 0.1]],
        [BOX, 0x143a14, [0.46, 0.08, 0.1], [0, -0.05, 0], [0, 0, 0.8]],
      ]);
      break;
  }
}

function ashModel(g: THREE.Group): void {
  add(g, [
    [BALL, 0x8c8d90, [0.8, 0.25, 0.7], [0, 0, 0]],
    [BALL, 0xb9bab9, [0.5, 0.2, 0.45], [0.05, 0.1, 0]],
    [BOX, 0x34343a, [0.14, 0.05, 0.1], [-0.2, 0.15, 0.1], [0, 0.5, 0]],
    [BOX, 0xd8662a, [0.05, 0.04, 0.05], [0.1, 0.22, -0.05]],
  ]);
}

function armourModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'armour' }>): void {
  const c = s.color;
  const hi = shade(c, 1.25);
  const lo = shade(c, 0.75);
  switch (s.piece) {
    case 'helm':
      add(g, [
        [BALL, c, [0.86, 0.8, 0.8], [0, 0.12, 0]],
        [BALL, hi, [0.4, 0.3, 0.3], [-0.12, 0.34, 0.14]],
        [LIMB, lo, [0.88, 0.1, 0.84], [0, -0.17, 0]],
        [BOX, 0x1a1210, [0.4, 0.26, 0.1], [0, -0.03, 0.36]],
        [BOX, hi, [0.09, 0.32, 0.08], [0, 0.0, 0.42]],
        [BOX, lo, [0.1, 0.34, 0.5], [-0.42, -0.02, 0.1]],
        [BOX, lo, [0.1, 0.34, 0.5], [0.42, -0.02, 0.1]],
        [BALL, 0xd8c070, [0.1, 0.1, 0.1], [0, 0.52, 0]],
      ]);
      break;
    case 'platebody':
      add(g, [
        [BOX, c, [0.7, 0.8, 0.4], [0, 0, 0]],
        [BOX, hi, [0.5, 0.3, 0.06], [0, 0.18, 0.22]],
        [BOX, lo, [0.72, 0.1, 0.42], [0, -0.35, 0]],
        [BALL, c, [0.32, 0.26, 0.32], [-0.5, 0.35, 0]],
        [BALL, c, [0.32, 0.26, 0.32], [0.5, 0.35, 0]],
        [BOX, c, [0.2, 0.55, 0.22], [-0.55, 0.05, 0]],
        [BOX, c, [0.2, 0.55, 0.22], [0.55, 0.05, 0]],
      ]);
      break;
    case 'platelegs':
      add(g, [
        [BOX, lo, [0.7, 0.14, 0.4], [0, 0.4, 0]],
        [BOX, c, [0.3, 0.8, 0.34], [-0.2, -0.05, 0]],
        [BOX, c, [0.3, 0.8, 0.34], [0.2, -0.05, 0]],
        [BOX, hi, [0.22, 0.2, 0.06], [-0.2, 0.15, 0.2]],
        [BOX, hi, [0.22, 0.2, 0.06], [0.2, 0.15, 0.2]],
      ]);
      break;
    case 'kiteshield':
      add(g, [
        [BOX, c, [0.65, 0.5, 0.08], [0, 0.2, 0]],
        [BOX, c, [0.4, 0.4, 0.08], [0, -0.2, 0], [0, 0, Math.PI / 4]],
        [BALL, 0xd8c070, [0.24, 0.24, 0.12], [0, 0.05, 0.06]],
        [BOX, hi, [0.5, 0.04, 0.1], [0, 0.42, 0]],
        [BOX, hi, [0.07, 0.8, 0.1], [0, 0.0, 0.0]],
        [BOX, lo, [0.6, 0.06, 0.1], [0, 0.22, 0.0]],
      ]);
      break;
    case 'cape':
      add(g, [
        [BOX, c, [0.62, 0.9, 0.08], [0, 0, 0]],
        [BOX, c, [0.8, 0.5, 0.08], [0, -0.3, 0]],
        [BOX, lo, [0.04, 0.8, 0.1], [-0.12, -0.05, 0]],
        [BOX, lo, [0.04, 0.8, 0.1], [0.12, -0.05, 0]],
        [BOX, 0xe0b84a, [0.86, 0.07, 0.1], [0, -0.56, 0]],
        [BOX, 0xe0b84a, [0.64, 0.06, 0.1], [0, 0.45, 0]],
        [BALL, 0xe0b84a, [0.12, 0.12, 0.1], [0, 0.4, 0.06]],
      ]);
      break;
    case 'hood':
      add(g, [
        [BALL, c, [0.8, 0.75, 0.8], [0, 0.1, 0]],
        [BALL, lo, [0.45, 0.4, 0.3], [0, 0.0, 0.3]],
        [BOX, c, [0.7, 0.3, 0.3], [0, -0.3, -0.08]],
      ]);
      break;
    case 'body':
      add(g, [
        [BOX, c, [0.7, 0.8, 0.38], [0, 0, 0]],
        [BOX, lo, [0.72, 0.08, 0.4], [0, -0.35, 0]],
        [BOX, 0xecd8a4, [0.04, 0.6, 0.04], [0, 0.0, 0.2]],
        [BOX, c, [0.24, 0.4, 0.26], [-0.5, 0.18, 0]],
        [BOX, c, [0.24, 0.4, 0.26], [0.5, 0.18, 0]],
      ]);
      break;
    case 'chaps':
      add(g, [
        [BOX, lo, [0.7, 0.12, 0.38], [0, 0.4, 0]],
        [BOX, c, [0.3, 0.8, 0.3], [-0.2, -0.05, 0]],
        [BOX, c, [0.3, 0.8, 0.3], [0.2, -0.05, 0]],
        [BOX, 0xecd8a4, [0.03, 0.6, 0.03], [-0.2, -0.05, 0.16]],
        [BOX, 0xecd8a4, [0.03, 0.6, 0.03], [0.2, -0.05, 0.16]],
      ]);
      break;
    case 'gloves':
      add(g, [
        [BOX, c, [0.5, 0.45, 0.2], [0, 0, 0]],
        [BOX, lo, [0.56, 0.18, 0.26], [0, -0.28, 0]],
        [BOX, c, [0.14, 0.32, 0.16], [0.34, 0.05, 0], [0, 0, -0.5]],
        [BOX, hi, [0.1, 0.06, 0.04], [0, 0.1, 0.11]],
      ]);
      break;
    case 'boots':
      add(g, [
        [BOX, c, [0.35, 0.65, 0.4], [-0.25, 0.1, -0.05]],
        [BOX, lo, [0.37, 0.18, 0.62], [-0.25, -0.22, 0.06]],
        [BOX, c, [0.35, 0.6, 0.4], [0.25, 0.1, 0.05]],
        [BOX, lo, [0.37, 0.18, 0.62], [0.25, -0.22, 0.16]],
      ]);
      break;
  }
}

function weaponModel(g: THREE.Group, s: Extract<ItemSpec, { kind: 'weapon' }>): void {
  const inner = new THREE.Group();
  buildWeaponShapes(inner, s.piece, s.color);
  inner.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.material = itemMat((m.material as THREE.MeshLambertMaterial).color.getHex());
  });
  // Hand frame is +Z; stand it up (+Y) and lean it 45 degrees so it reads in an icon.
  inner.rotation.set(-HALF, 0, 0);
  g.add(inner);
}

/** Tools whose head is a flat plate: yaw it face-on to the icon camera and lean it like the weapons. */
const FACE_ON_TOOLS = new Set(['axe', 'pickaxe']);

/** Yaw (blade plane faces the icon camera) then lean 45 degrees in screen space. */
function faceCamera(g: THREE.Group): THREE.Group {
  // Ry(+45) aims local z at the icon camera, so the lean about z is a lean in screen space; the inner Ry(-45) then
  // turns the model's blade plane (normal x) to face the camera.
  const yaw = new THREE.Group();
  yaw.rotation.y = -Math.PI / 4;
  yaw.add(g);
  const lean = new THREE.Group();
  lean.rotation.z = -Math.PI / 4;
  lean.add(yaw);
  const out = new THREE.Group();
  out.rotation.y = Math.PI / 4;
  out.add(lean);
  return out;
}

/** Yaw only: the model's XY plane (its front, +z) faces the icon camera. */
function faceFront(g: THREE.Group): THREE.Group {
  const out = new THREE.Group();
  out.rotation.y = Math.PI / 4;
  out.add(g);
  return out;
}
const FRONT_DROPS = new Set(['bone_fragment', 'bat_wing', 'goblin_charm', 'feather']);

/** Re-centre the model on the origin by its bounding box (so icon framing is symmetric). */
function center(root: THREE.Group): THREE.Group {
  root.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3());
  const out = new THREE.Group();
  root.position.sub(c);
  out.add(root);
  out.updateMatrixWorld(true);
  return out;
}

/** Build the 3D model for an item id, centred on the origin, or null (use the SVG icon). */
export function buildItemModel(id: string): THREE.Group | null {
  const s = specFor(id);
  if (!s) return null;
  const g = new THREE.Group();
  g.name = `item_${id}`;
  switch (s.kind) {
    case 'log':
      logModel(g, s);
      break;
    case 'ore':
      oreModel(g, s);
      break;
    case 'ash':
      ashModel(g);
      break;
    case 'bar':
      barModel(g, s.color);
      break;
    case 'fish':
      fishModel(g, s);
      break;
    case 'shrimp':
      shrimpModel(g, s);
      break;
    case 'meat':
      meatModel(g, s);
      break;
    case 'tool':
      toolModel(g, s);
      break;
    case 'bone':
      boneModel(g, s);
      break;
    case 'drop':
      dropModel(g, s.drop);
      break;
    case 'weapon':
      weaponModel(g, s);
      break;
    case 'armour':
      armourModel(g, s);
      break;
  }
  const faceOn = s.kind === 'weapon' || (s.kind === 'tool' && FACE_ON_TOOLS.has(s.tool));
  const front =
    s.kind === 'fish' ||
    s.kind === 'shrimp' ||
    s.kind === 'bone' ||
    s.kind === 'armour' ||
    (s.kind === 'meat' && s.cut === 'drumstick') ||
    (s.kind === 'drop' && FRONT_DROPS.has(s.drop));
  return center(faceOn ? faceCamera(g) : front ? faceFront(g) : g);
}

/** OSRS-like inventory icon view: tilted ~30 degrees, rotated 45 degrees, orthographic. */
export const ICON_CAMERA = {
  tiltDeg: 30,
  flatTiltDeg: 48,
  yawDeg: 45,
  fill: 0.9,
  distance: 10,
} as const;

/** Item kinds that lie flat (their silhouette shows from above): a steeper top-down tilt. */
const FLAT_KINDS = new Set(['bar', 'ash']);
const FLAT_DROPS = new Set(['cowhide', 'wolf_pelt', 'bandit_bandana']);

/** Camera tilt (degrees) for an item id: flat items are viewed more from above. */
export function iconTiltFor(id: string): number {
  const s = specFor(id);
  if (!s) return ICON_CAMERA.tiltDeg;
  const flat = FLAT_KINDS.has(s.kind) || (s.kind === 'drop' && FLAT_DROPS.has(s.drop));
  if (s.kind === 'meat' && s.cut === 'slab') return ICON_CAMERA.flatTiltDeg;
  return flat ? ICON_CAMERA.flatTiltDeg : ICON_CAMERA.tiltDeg;
}

/**
 * Orthographic camera framing `model` so its largest projected extent fills `ICON_CAMERA.fill` of a square, centred
 * on the projected bounds (measured from real mesh vertices).
 */
export function frameIconCamera(
  model: THREE.Object3D,
  tiltDeg: number = ICON_CAMERA.tiltDeg,
): THREE.OrthographicCamera {
  const tilt = (tiltDeg * Math.PI) / 180;
  const yaw = (ICON_CAMERA.yawDeg * Math.PI) / 180;
  const d = ICON_CAMERA.distance;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, d * 2);
  cam.position.set(
    Math.sin(yaw) * Math.cos(tilt) * d,
    Math.sin(tilt) * d,
    Math.cos(yaw) * Math.cos(tilt) * d,
  );
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld(true);
  model.updateMatrixWorld(true);
  const inv = cam.matrixWorldInverse;
  const v = new THREE.Vector3();
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      x0 = Math.min(x0, v.x);
      x1 = Math.max(x1, v.x);
      y0 = Math.min(y0, v.y);
      y1 = Math.max(y1, v.y);
    }
  });
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const half = Math.max((x1 - x0) / 2, (y1 - y0) / 2, 0.0001) / ICON_CAMERA.fill;
  cam.left = cx - half;
  cam.right = cx + half;
  cam.top = cy + half;
  cam.bottom = cy - half;
  cam.updateProjectionMatrix();
  return cam;
}

/** Bright key (upper left) + cool fill + strong rim light so icons separate from dark slot backgrounds. */
export function createIconLights(): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.AmbientLight(0xffffff, 1.05));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.3);
  key.position.set(-4, 7, 4);
  const fill = new THREE.DirectionalLight(0xd0dcff, 0.8);
  fill.position.set(5, 2, 3);
  const rim = new THREE.DirectionalLight(0xfff8ee, 1.2);
  rim.position.set(3, 3, -5);
  g.add(key, fill, rim);
  return g;
}
