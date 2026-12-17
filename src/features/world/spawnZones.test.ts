import { describe, expect, it } from 'vitest';
import {
  PLAYER_SPAWN,
  RESPAWN_POINT,
  SPAWN_ZONES,
  buildingAt,
  createWorldCollisionGrid,
  WORLD_OBJECT_SPAWNS,
  OBJECT_SPAWNS,
  zoneTiles,
} from './index';
import { WORLD_DEF } from './logic';

const ZONE_IDS = [
  'starter_field',
  'goblin_camp',
  'spider_cellar',
  'wolf_hills',
  'bandit_camp',
  'skeleton_crypt',
];
const STARTER = ['starter_field', 'goblin_camp'];
const TOUGH = ['wolf_hills', 'bandit_camp', 'skeleton_crypt'];

const dist = (id: string): number => {
  const tiles = zoneTiles(id);
  const cx = tiles.reduce((s, t) => s + t.x, 0) / tiles.length;
  const cy = tiles.reduce((s, t) => s + t.y, 0) / tiles.length;
  return Math.abs(cx - PLAYER_SPAWN.x) + Math.abs(cy - PLAYER_SPAWN.y);
};

describe('spawn zones', () => {
  it('defines every zone id with unique ids and plenty of tiles', () => {
    expect(new Set(SPAWN_ZONES.map((z) => z.id)).size).toBe(SPAWN_ZONES.length);
    for (const id of ZONE_IDS) expect(zoneTiles(id).length, id).toBeGreaterThanOrEqual(30);
    expect(zoneTiles('nope')).toEqual([]);
  });

  it('only returns open walkable tiles outside buildings, water and objects', () => {
    const grid = createWorldCollisionGrid();
    for (const id of ZONE_IDS) {
      for (const t of zoneTiles(id)) {
        expect(grid.isWalkable(t.x, t.y)).toBe(true);
        expect(['grass', 'flowers']).toContain(WORLD_DEF.terrainAt(t.x, t.y));
        expect(buildingAt(t.x, t.y)).toBeNull();
      }
    }
  });

  it('puts tougher zones farther from spawn than starter zones', () => {
    for (const s of STARTER)
      for (const t of TOUGH) expect(dist(t), `${t}>${s}`).toBeGreaterThan(dist(s));
    expect(dist('spider_cellar')).toBeGreaterThan(dist('starter_field'));
  });

  it('every zone is reachable from the player spawn', () => {
    const grid = createWorldCollisionGrid();
    const seen = new Set<string>([`${PLAYER_SPAWN.x},${PLAYER_SPAWN.y}`]);
    const q = [PLAYER_SPAWN];
    while (q.length) {
      const c = q.pop()!;
      for (const [dx = 0, dy = 0] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = c.x + dx;
        const y = c.y + dy;
        if (!grid.isWalkable(x, y) || seen.has(`${x},${y}`)) continue;
        seen.add(`${x},${y}`);
        q.push({ x, y });
      }
    }
    for (const id of ZONE_IDS) {
      const first = zoneTiles(id)[0];
      expect(first && seen.has(`${first.x},${first.y}`), id).toBe(true);
    }
  });

  it('respawn point is walkable', () => {
    expect(createWorldCollisionGrid().isWalkable(RESPAWN_POINT.x, RESPAWN_POINT.y)).toBe(true);
  });

  it('aggressive zones keep >= 6 tiles (Chebyshev) from every path, bridge and facility tile', () => {
    const AGGRESSIVE = ['spider_cellar', 'wolf_hills', 'bandit_camp', 'skeleton_crypt'];
    const MIN = 6;
    const hazards: { x: number; y: number }[] = [...WORLD_OBJECT_SPAWNS, ...OBJECT_SPAWNS].map(
      (o) => ({ x: o.x, y: o.y }),
    );
    for (let y = 0; y < 100; y++)
      for (let x = 0; x < 130; x++) {
        const t = WORLD_DEF.terrainAt(x, y);
        if (t === 'path' || t === 'bridge') hazards.push({ x, y });
      }
    expect(hazards.length).toBeGreaterThan(50);
    for (const id of AGGRESSIVE)
      for (const z of zoneTiles(id))
        for (const h of hazards)
          expect(
            Math.max(Math.abs(z.x - h.x), Math.abs(z.y - h.y)),
            `${id} ${z.x},${z.y}`,
          ).toBeGreaterThanOrEqual(MIN);
  });
});
