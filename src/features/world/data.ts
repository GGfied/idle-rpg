import type { Tile } from '@core/contracts';
import type {
  AreaInfo,
  AreaZone,
  BuildingDef,
  MapLabel,
  MapPatch,
  NamedLocation,
  FishingSpotSpawn,
  NpcSpawn,
  ObjectSpawn,
  RegionData,
  RockSpawn,
  SpawnZone,
  TerrainKind,
  TreeSpawn,
} from './types';
import { FERNHAVEN_ROWS, FERNHAVEN_X0, FERNHAVEN_Y0 } from './areas/fernhaven';
import { FOREST_ROWS, FOREST_X0, FOREST_Y0 } from './areas/forest';
import { LAKE_ROWS, LAKE_X0, LAKE_Y0 } from './areas/lake';
import { OLD_GROVE_ROWS, OLD_GROVE_X0, OLD_GROVE_Y0 } from './areas/oldGrove';
import { VILLAGE_ROWS } from './areas/village';

const t = (nodeId: string, defId: TreeSpawn['defId'], x: number, y: number): TreeSpawn => ({
  nodeId,
  defId,
  x,
  y,
});

export const VILLAGE_TREES: readonly TreeSpawn[] = [
  t('tree_1', 'tree', 15, 18),
  t('tree_2', 'tree', 16, 19),
  t('tree_3', 'tree', 15, 20),
  t('tree_4', 'tree', 14, 21),
  t('tree_5', 'tree', 16, 21),
  t('tree_6', 'tree', 21, 10),
  t('tree_7', 'tree', 23, 10),
  t('tree_8', 'tree', 22, 11),
  t('tree_9', 'tree', 20, 9),
  t('tree_10', 'tree', 6, 12),
  t('tree_11', 'tree', 7, 13),
  t('tree_12', 'tree', 5, 13),
  t('oak_1', 'oak_tree', 22, 21),
  t('oak_2', 'oak_tree', 24, 22),
  t('oak_3', 'oak_tree', 23, 23),
  t('oak_4', 'oak_tree', 26, 20),
];

const r = (nodeId: string, defId: RockSpawn['defId'], x: number, y: number): RockSpawn => ({
  nodeId,
  defId,
  x,
  y,
});

/**
 * Stonefold Quarry (x69-79, y41-46): a rocky clearing east of the Greatmere road (x66), 6-11 tiles
 * north of the Greatmere Bank booth (72,52). Rocks block movement like trees. Instance ids are node ids.
 */
export const QUARRY_ROCKS: readonly RockSpawn[] = [
  r('quarry_copper_1', 'copper_rock', 73, 41),
  r('quarry_copper_2', 'copper_rock', 75, 41),
  r('quarry_copper_3', 'copper_rock', 74, 43),
  r('quarry_copper_4', 'copper_rock', 77, 43),
  r('quarry_tin_1', 'tin_rock', 70, 44),
  r('quarry_tin_2', 'tin_rock', 72, 44),
  r('quarry_tin_3', 'tin_rock', 71, 46),
  r('quarry_tin_4', 'tin_rock', 73, 46),
  r('quarry_iron_1', 'iron_rock', 77, 45),
  r('quarry_iron_2', 'iron_rock', 79, 43),
  r('quarry_iron_3', 'iron_rock', 78, 46),
  r('quarry_coal_1', 'coal_rock', 70, 42),
  r('quarry_coal_2', 'coal_rock', 75, 45),
  r('quarry_coal_3', 'coal_rock', 76, 42),
];

/** Old Grove ore: iron and coal along the south wall (rows y66-67). */
export const GROVE_ROCKS: readonly RockSpawn[] = [
  r('grove_iron_1', 'iron_rock', 6, 67),
  r('grove_iron_2', 'iron_rock', 8, 67),
  r('grove_iron_3', 'iron_rock', 10, 66),
  r('grove_coal_1', 'coal_rock', 13, 67),
  r('grove_coal_2', 'coal_rock', 15, 66),
  r('grove_coal_3', 'coal_rock', 17, 67),
];

/**
 * Greatmere shore fishing spots. Each spot hops between its candidate WATER tiles (y51, beside the
 * sand at y52); the first tile is the starting one. `defId` is fishing's spot def id.
 */
export const FISHING_SPOTS: readonly FishingSpotSpawn[] = [
  {
    spotId: 'shore_net_1',
    defId: 'net_spot',
    tiles: [
      { x: 56, y: 51 },
      { x: 58, y: 51 },
      { x: 60, y: 51 },
      { x: 59, y: 51 },
    ],
  },
  {
    spotId: 'shore_bait_1',
    defId: 'bait_spot',
    tiles: [
      { x: 48, y: 51 },
      { x: 50, y: 51 },
      { x: 52, y: 51 },
      { x: 54, y: 51 },
    ],
  },
  {
    spotId: 'shore_net_2',
    defId: 'net_spot',
    tiles: [
      { x: 38, y: 51 },
      { x: 40, y: 51 },
      { x: 42, y: 51 },
      { x: 45, y: 51 },
    ],
  },
  {
    spotId: 'shore_bait_2',
    defId: 'bait_spot',
    tiles: [
      { x: 26, y: 51 },
      { x: 29, y: 51 },
      { x: 32, y: 51 },
      { x: 35, y: 51 },
    ],
  },
  // Old Grove pond (water x14-17, y60-63); every tile has a walkable shore neighbour inside the grove.
  {
    spotId: 'grove_net_1',
    defId: 'net_spot',
    tiles: [
      { x: 14, y: 60 },
      { x: 14, y: 62 },
      { x: 15, y: 63 },
    ],
  },
  {
    spotId: 'grove_bait_1',
    defId: 'bait_spot',
    tiles: [
      { x: 14, y: 61 },
      { x: 14, y: 63 },
      { x: 16, y: 63 },
    ],
  },
];

/** Interactive objects. They block movement; players use them from an adjacent tile. */
export const VILLAGE_OBJECTS: readonly ObjectSpawn[] = [
  { objectId: 'bank_booth_1', kind: 'bank_booth', x: 12, y: 9 },
  { objectId: 'bank_booth_2', kind: 'bank_booth', x: 14, y: 9 },
];

/** NPCs standing on the enclosed staff tiles behind each bank booth (no wandering). */
export const VILLAGE_NPCS: readonly NpcSpawn[] = [
  { spawnId: 'banker_1', npcId: 'banker', x: 12, y: 8, wanderRadius: 0 },
  { spawnId: 'banker_2', npcId: 'banker_f', x: 14, y: 8, wanderRadius: 0 },
];

export const VILLAGE_LOCATIONS: Readonly<Record<string, NamedLocation>> = {
  start_village: { id: 'start_village', name: 'Willowbrook Green', tile: { x: 18, y: 15 } },
  oak_grove: { id: 'oak_grove', name: 'Oak Grove', tile: { x: 24, y: 21 } },
  hut_door: { id: 'hut_door', name: 'Old Hut', tile: { x: 27, y: 9 } },
  bank: { id: 'bank', name: 'Willowbrook Bank', tile: { x: 12, y: 10 } },
  shrine: { id: 'shrine', name: 'Willowbrook Shrine', tile: { x: 19, y: 17 } },
  lakeshore: { id: 'lakeshore', name: 'Lakeshore', tile: { x: 34, y: 15 } },
};

/**
 * Area zones in world tile coordinates, inclusive. The first zone containing a tile wins, so list
 * specific zones before broad ones. Rectangles use world coordinates, so a chunked world only
 * appends zones; nothing depends on chunk layout.
 */
export const VILLAGE_AREAS: readonly AreaZone[] = [
  {
    id: 'willowbrook_bank',
    kind: 'village',
    name: 'Willowbrook Bank',
    x0: 10,
    y0: 8,
    x1: 16,
    y1: 13,
  },
  { id: 'willowbrook', kind: 'village', name: 'Willowbrook Green', x0: 12, y0: 3, x1: 30, y1: 17 },
  { id: 'oak_grove', kind: 'forest', name: 'Oak Grove', x0: 12, y0: 18, x1: 28, y1: 24 },
  { id: 'west_copse', kind: 'forest', name: 'West Copse', x0: 3, y0: 10, x1: 9, y1: 15 },
  { id: 'east_lake', kind: 'lake', name: 'Mirror Lake', x0: 34, y0: 0, x1: 39, y1: 24 },
  { id: 'south_shore', kind: 'shore', name: 'Southern Shore', x0: 0, y0: 25, x1: 39, y1: 29 },
];

/** ASCII legend: G grass, . path, ~ water, s sand, # wall, f flowers, = wooden floor, b bridge. T/O = grass + tree/oak. */
export const TERRAIN_LEGEND: Readonly<Record<string, TerrainKind>> = {
  G: 'grass',
  '.': 'path',
  '~': 'water',
  s: 'sand',
  '#': 'wall',
  f: 'flowers',
  '=': 'floor',
  b: 'bridge',
  T: 'grass',
  O: 'grass',
};

/** Legend chars that also place a tree, with the woodcutting node def id. */
export const TREE_CHARS: Readonly<Record<string, 'tree' | 'oak_tree'>> = {
  T: 'tree',
  O: 'oak_tree',
};

/** Terrain kinds that block movement. */
export const BLOCKING_TERRAIN: readonly TerrainKind[] = ['water', 'wall'];

/** Chunk edge length in tiles. */
export const CHUNK_SIZE = 32;

/** World size in chunks (4x3 chunks of 32x32 = 128x96 tiles). */
export const WORLD_CHUNKS = { width: 4, height: 3 } as const;

/** Terrain used where no patch paints. */
export const BASE_TERRAIN_CHAR = 'G';

/** Patches stamped in order; later patches overwrite earlier ones. The village goes last so it is exact. */
export const MAP_PATCHES: readonly MapPatch[] = [
  { id: 'lake', x0: LAKE_X0, y0: LAKE_Y0, rows: LAKE_ROWS, treePrefix: 'shore' },
  { id: 'forest', x0: FOREST_X0, y0: FOREST_Y0, rows: FOREST_ROWS, treePrefix: 'forest' },
  { id: 'fernhaven', x0: FERNHAVEN_X0, y0: FERNHAVEN_Y0, rows: FERNHAVEN_ROWS, treePrefix: 'fern' },
  // Short path from the y53 shore road to the Old Grove gate (11,57).
  { id: 'old_grove_road', x0: 11, y0: 54, rows: ['.', '.', '.'] },
  {
    id: 'old_grove',
    x0: OLD_GROVE_X0,
    y0: OLD_GROVE_Y0,
    rows: OLD_GROVE_ROWS,
    treePrefix: 'grove',
  },
  { id: 'village', x0: 0, y0: 0, rows: VILLAGE_ROWS },
];

/** The original 40x30 village region; legacy consumers still use it. */
export const WORLD: RegionData = {
  id: 'start_village',
  name: 'Willowbrook Green',
  width: 40,
  height: 30,
};

export const PLAYER_SPAWN: Tile = { x: 18, y: 15 };

/** Legacy names: the village's 40x30 rows and its trees, objects and NPCs (original ids). */
export const MAP_ROWS = VILLAGE_ROWS;
export const OBJECT_SPAWNS = VILLAGE_OBJECTS;
export const NPC_SPAWNS = VILLAGE_NPCS;
export const TREE_SPAWNS = VILLAGE_TREES;

/** Interactive objects. They block movement; players use them from an adjacent tile. */
export const WORLD_OBJECT_SPAWNS: readonly ObjectSpawn[] = [
  ...VILLAGE_OBJECTS,
  // Fernhaven bank (building at 90..98, 60..67)
  { objectId: 'bank_booth_3', kind: 'bank_booth', x: 93, y: 62 },
  { objectId: 'bank_booth_4', kind: 'bank_booth', x: 95, y: 62 },
  // Greatmere shore path (y53): booth on the grass just north of it, reached from (72,53).
  { objectId: 'bank_booth_5', kind: 'bank_booth', x: 72, y: 52 },
  // Whispering Wood path (y15): chest on the grass just north of it, reached from (48,15).
  { objectId: 'deposit_chest_1', kind: 'deposit_chest', x: 48, y: 14 },
  // Willowbrook Smithy: on the grass north of the road, beside Brannoc (23,14); stand at (23,12).
  { objectId: 'village_furnace', kind: 'furnace', x: 22, y: 12 },
  { objectId: 'village_anvil', kind: 'anvil', x: 24, y: 12 },
  // Willowbrook Shrine: on the grass just east of the south road (x18), south of the green.
  { objectId: 'village_altar', kind: 'altar', x: 20, y: 17 },
  // Old Grove gate: the only opening in the grove wall. Walkable in the data (see PASSABLE_OBJECT_KINDS);
  // the app blocks it while the 10 QP requirement is unmet.
  { objectId: 'old_grove_gate', kind: 'qp_gate', x: 11, y: 57 },
  // Cart stops: on grass beside a walkable tile (see CART_DESTINATIONS).
  { objectId: 'cart_willowbrook', kind: 'cart_stop', x: 20, y: 14 },
  { objectId: 'cart_quarry', kind: 'cart_stop', x: 68, y: 41 },
  { objectId: 'cart_old_grove', kind: 'cart_stop', x: 13, y: 58 },
];

/** Object kinds that do not block movement (the app decides passability, e.g. a locked gate). */
export const PASSABLE_OBJECT_KINDS: readonly ObjectSpawn['kind'][] = ['qp_gate'];

/** Cart-stop instance id to the named location where the cart drops you (a walkable tile beside the stop). */
export const CART_DESTINATIONS: Readonly<Record<string, string>> = {
  cart_willowbrook: 'cart_willowbrook_dest',
  cart_quarry: 'cart_quarry_dest',
  cart_old_grove: 'cart_old_grove_dest',
};

/** NPCs standing on the enclosed staff tiles behind each bank booth (no wandering). */
export const WORLD_NPC_SPAWNS: readonly NpcSpawn[] = [
  ...VILLAGE_NPCS,
  {
    spawnId: 'banker_3',
    npcId: 'banker',
    x: 93,
    y: 61,
    wanderRadius: 0,
    dialogueVars: { place: 'Fernhaven' },
  },
  {
    spawnId: 'banker_4',
    npcId: 'banker_f',
    x: 95,
    y: 61,
    wanderRadius: 0,
    dialogueVars: { place: 'Fernhaven' },
  },
  // Willowbrook Arms trader: on the grass just north of the village road (y15), east of the bank path.
  { spawnId: 'arms_trader_1', npcId: 'arms_trader', x: 23, y: 14, wanderRadius: 0 },
  // Tutorial NPCs. Guide: grass beside the south road just below the player spawn (18,15).
  { spawnId: 'village_guide_1', npcId: 'village_guide', x: 19, y: 16, wanderRadius: 0 },
  // Guild clerk: grass south of the village road, east of the bank path.
  { spawnId: 'guild_clerk_1', npcId: 'guild_clerk', x: 15, y: 16, wanderRadius: 0 },
  // Quarry foreman: open grass at the west edge of Stonefold Quarry, 2 tiles from the Greatmere road.
  { spawnId: 'quarry_foreman_1', npcId: 'quarry_foreman', x: 68, y: 43, wanderRadius: 0 },
];

export const namedLocations: Readonly<Record<string, NamedLocation>> = {
  ...VILLAGE_LOCATIONS,
  causeway: { id: 'causeway', name: 'Lake Causeway', tile: { x: 37, y: 15 } },
  whispering_wood: { id: 'whispering_wood', name: 'Whispering Wood', tile: { x: 48, y: 15 } },
  oak_ridge: { id: 'oak_ridge', name: 'Oak Ridge', tile: { x: 66, y: 10 } },
  greatmere_shore: { id: 'greatmere_shore', name: 'Greatmere Shore', tile: { x: 30, y: 53 } },
  fernhaven: { id: 'fernhaven', name: 'Fernhaven', tile: { x: 102, y: 69 } },
  fernhaven_bank: { id: 'fernhaven_bank', name: 'Fernhaven Bank', tile: { x: 94, y: 68 } },
  stonefold_quarry: { id: 'stonefold_quarry', name: 'Stonefold Quarry', tile: { x: 71, y: 43 } },
  old_grove: { id: 'old_grove', name: 'The Old Grove', tile: { x: 11, y: 60 } },
  old_grove_gate: { id: 'old_grove_gate', name: 'Old Grove Gate', tile: { x: 11, y: 56 } },
  cart_willowbrook_dest: {
    id: 'cart_willowbrook_dest',
    name: 'Willowbrook Cart Stop',
    tile: { x: 20, y: 15 },
  },
  cart_quarry_dest: {
    id: 'cart_quarry_dest',
    name: 'Stonefold Cart Stop',
    tile: { x: 67, y: 41 },
  },
  cart_old_grove_dest: {
    id: 'cart_old_grove_dest',
    name: 'Old Grove Cart Stop',
    tile: { x: 12, y: 58 },
  },
};

/** Fallback for tiles outside every zone. */
export const DEFAULT_AREA: AreaInfo = { id: 'wilds', kind: 'default', name: 'The Wilds' };

/**
 * Area zones in world tile coordinates, inclusive; the first zone containing a tile wins. The
 * original village zones come first and stay untouched; new zones are appended.
 */
export const AREA_ZONES: readonly AreaZone[] = [
  ...VILLAGE_AREAS,
  { id: 'oak_ridge', kind: 'forest', name: 'Oak Ridge', x0: 62, y0: 0, x1: 79, y1: 25 },
  // Spider Grove sits inside Whispering Wood; listed first so it wins the overlap.
  { id: 'spider_grove', kind: 'forest', name: 'Spider Grove', x0: 46, y0: 1, x1: 58, y1: 8 },
  { id: 'whispering_wood', kind: 'forest', name: 'Whispering Wood', x0: 40, y0: 0, x1: 79, y1: 25 },
  { id: 'greatmere_shore', kind: 'shore', name: 'Greatmere Shore', x0: 0, y0: 52, x1: 79, y1: 55 },
  { id: 'greatmere', kind: 'lake', name: 'Greatmere', x0: 0, y0: 26, x1: 62, y1: 51 },
  {
    id: 'fernhaven_bank',
    kind: 'village',
    name: 'Fernhaven Bank',
    x0: 89,
    y0: 59,
    x1: 99,
    y1: 68,
  },
  { id: 'fernhaven', kind: 'village', name: 'Fernhaven', x0: 82, y0: 55, x1: 114, y1: 75 },
  // Rocky clearing inside Greatmere East; listed first so it wins the overlap. Kind 'default'
  // until world and audio share a 'mine' area kind.
  {
    id: 'stonefold_quarry',
    kind: 'default',
    name: 'Stonefold Quarry',
    x0: 69,
    y0: 41,
    x1: 79,
    y1: 46,
  },
  // Tree pocket east of the lake. y52 stays Greatmere Shore (listed earlier, wins).
  { id: 'greatmere_east', kind: 'forest', name: 'Greatmere East', x0: 63, y0: 26, x1: 79, y1: 51 },
  // Combat areas (see SPAWN_ZONES): starter ones near the village, tougher ones far out.
  {
    id: 'willowbrook_meadow',
    kind: 'default',
    name: 'Willowbrook Meadow',
    x0: 0,
    y0: 17,
    x1: 10,
    y1: 24,
  },
  { id: 'goblin_camp', kind: 'default', name: 'Goblin Camp', x0: 0, y0: 0, x1: 9, y1: 6 },
  { id: 'wolf_hills', kind: 'default', name: 'Wolf Hills', x0: 82, y0: 4, x1: 102, y1: 20 },
  { id: 'bandit_camp', kind: 'default', name: 'Bandit Camp', x0: 84, y0: 30, x1: 100, y1: 42 },
  {
    id: 'skeleton_crypt',
    kind: 'default',
    name: 'Skeleton Crypt',
    x0: 100,
    y0: 80,
    x1: 118,
    y1: 92,
  },
  { id: 'old_grove', kind: 'forest', name: 'The Old Grove', x0: 4, y0: 57, x1: 18, y1: 68 },
];

/** Walled structures; rects derived from the wall tiles in the ASCII patches (door on the edge). */
export const BUILDINGS: readonly BuildingDef[] = [
  {
    id: 'willowbrook_bank',
    name: 'Willowbrook Bank',
    rect: { x: 9, y: 7, w: 9, h: 8 },
    doors: [{ x: 13, y: 14 }],
    roof: 'slate',
    style: 'bank',
  },
  {
    id: 'old_hut',
    name: 'Old Hut',
    rect: { x: 24, y: 4, w: 7, h: 5 },
    doors: [{ x: 27, y: 8 }],
    roof: 'thatch',
    style: 'hut',
  },
  {
    id: 'fernhaven_bank',
    name: 'Fernhaven Bank',
    rect: { x: 90, y: 60, w: 9, h: 8 },
    doors: [{ x: 94, y: 67 }],
    roof: 'tile',
    style: 'bank',
  },
];

/** Facility minimap labels (icon 'bank', at the booth group). Region labels are derived in logic.ts. */
export const FACILITY_LABELS: readonly MapLabel[] = [
  { text: 'Willowbrook Bank', x: 13, y: 9, kind: 'facility', icon: 'bank' },
  { text: 'Fernhaven Bank', x: 94, y: 62, kind: 'facility', icon: 'bank' },
  { text: 'Greatmere Bank', x: 72, y: 52, kind: 'facility', icon: 'bank' },
];

/** Where the player reappears after dying (the save point): Willowbrook Green, on the path. */
export const RESPAWN_POINT: Tile = PLAYER_SPAWN;

/**
 * Monster spawn zones (ids are used by `monsters`). Inclusive world-tile rects over open grass, clear of
 * paths, water, buildings and facilities; `zoneTiles` keeps only walkable grass/flower tiles.
 */
export const SPAWN_ZONES: readonly SpawnZone[] = [
  { id: 'starter_field', name: 'Willowbrook Meadow', rects: [{ x0: 0, y0: 17, x1: 10, y1: 24 }] },
  { id: 'goblin_camp', name: 'Goblin Camp', rects: [{ x0: 0, y0: 0, x1: 9, y1: 6 }] },
  { id: 'spider_cellar', name: 'Spider Grove', rects: [{ x0: 46, y0: 1, x1: 58, y1: 8 }] },
  { id: 'wolf_hills', name: 'Wolf Hills', rects: [{ x0: 84, y0: 6, x1: 100, y1: 18 }] },
  { id: 'bandit_camp', name: 'Bandit Camp', rects: [{ x0: 86, y0: 31, x1: 98, y1: 41 }] },
  { id: 'skeleton_crypt', name: 'Skeleton Crypt', rects: [{ x0: 102, y0: 82, x1: 116, y1: 90 }] },
  // Inside the walled Old Grove, south of the gate and clear of the cart stop.
  { id: 'old_grove', name: 'The Old Grove', rects: [{ x0: 6, y0: 62, x1: 13, y1: 65 }] },
];
