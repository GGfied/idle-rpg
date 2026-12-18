import { describe, expect, it } from 'vitest';
import { pointKey } from '@core/utils';
import {
  CART_DESTINATIONS,
  FISHING_SPOTS,
  GROVE_ROCKS,
  PLAYER_SPAWN,
  RESPAWN_POINT,
  WORLD_OBJECT_SPAWNS,
  areaAt,
  createWorldCollisionGrid,
  namedLocations,
  zoneTiles,
} from './index';
import { WORLD_DEF } from './logic';

const GRID = createWorldCollisionGrid();
const GATE = WORLD_OBJECT_SPAWNS.find((o) => o.objectId === 'old_grove_gate')!;
const inGrove = (x: number, y: number) => areaAt(x, y).id === 'old_grove';
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** BFS from the player spawn; `block` tiles are treated as walls. Returns reached keys. */
function reach(block?: string): Set<string> {
  const seen = new Set<string>([pointKey(PLAYER_SPAWN)]);
  const q = [PLAYER_SPAWN];
  while (q.length) {
    const c = q.pop()!;
    for (const [dx, dy] of DIRS) {
      const n = { x: c.x + dx, y: c.y + dy };
      const k = pointKey(n);
      if (!GRID.isWalkable(n.x, n.y) || seen.has(k) || k === block) continue;
      seen.add(k);
      q.push(n);
    }
  }
  return seen;
}

describe('Old Grove', () => {
  it('has a gate object on a walkable tile at the wall line', () => {
    expect(GATE).toMatchObject({ kind: 'qp_gate', x: 11, y: 57 });
    expect(GRID.isWalkable(GATE.x, GATE.y)).toBe(true);
    expect(inGrove(GATE.x, GATE.y)).toBe(true);
  });

  it('is entered only through the gate tile', () => {
    const open = [...reach()].filter((k) => {
      const [x, y] = k.split(',').map(Number);
      return inGrove(x!, y!);
    });
    expect(open.length).toBeGreaterThan(100);
    const closed = [...reach(pointKey(GATE))].filter((k) => {
      const [x, y] = k.split(',').map(Number);
      return inGrove(x!, y!);
    });
    expect(closed).toEqual([]);
  });

  it('places oaks, rocks, fishing and the monster zone on valid tiles inside', () => {
    const trees = WORLD_DEF.spawns.filter((s) => s.type === 'tree' && inGrove(s.x, s.y));
    expect(trees.length).toBeGreaterThanOrEqual(4);
    expect(trees.every((t) => t.ref === 'oak_tree')).toBe(true);
    expect(GROVE_ROCKS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(GROVE_ROCKS.map((r) => r.defId)).size).toBe(2);
    const seen = reach();
    for (const r of GROVE_ROCKS) {
      expect(inGrove(r.x, r.y), r.nodeId).toBe(true);
      expect(WORLD_DEF.terrainAt(r.x, r.y)).toBe('grass');
      expect(GRID.isWalkable(r.x, r.y)).toBe(false);
      expect(
        DIRS.some(([dx, dy]) => seen.has(`${r.x + dx},${r.y + dy}`)),
        r.nodeId,
      ).toBe(true);
    }
    for (const s of FISHING_SPOTS.filter((f) => f.spotId.startsWith('grove_'))) {
      for (const t of s.tiles) {
        expect(WORLD_DEF.terrainAt(t.x, t.y)).toBe('water');
        expect(inGrove(t.x, t.y)).toBe(true);
        expect(DIRS.some(([dx, dy]) => seen.has(`${t.x + dx},${t.y + dy}`))).toBe(true);
      }
    }
    const zone = zoneTiles('old_grove');
    expect(zone.length).toBeGreaterThanOrEqual(30);
    expect(zone.every((t) => inGrove(t.x, t.y) && GRID.isWalkable(t.x, t.y))).toBe(true);
    expect(namedLocations.old_grove).toBeDefined();
    expect(
      GRID.isWalkable(namedLocations.old_grove!.tile.x, namedLocations.old_grove!.tile.y),
    ).toBe(true);
  });
});

describe('cart stops', () => {
  const stops = WORLD_OBJECT_SPAWNS.filter((o) => o.kind === 'cart_stop');

  it('are cart_willowbrook, cart_quarry and cart_old_grove, each with a registered destination', () => {
    expect(stops.map((s) => s.objectId).sort()).toEqual([
      'cart_old_grove',
      'cart_quarry',
      'cart_willowbrook',
    ]);
    expect(Object.keys(CART_DESTINATIONS).sort()).toEqual(stops.map((s) => s.objectId).sort());
    for (const s of stops) {
      const loc = namedLocations[CART_DESTINATIONS[s.objectId]!];
      expect(loc, s.objectId).toBeDefined();
      expect(GRID.isWalkable(loc!.tile.x, loc!.tile.y)).toBe(true);
      expect(Math.abs(loc!.tile.x - s.x) + Math.abs(loc!.tile.y - s.y), s.objectId).toBe(1);
      expect(GRID.isWalkable(s.x, s.y)).toBe(false);
    }
  });

  it('outside stops are reachable from spawn; the grove stop only through the gate', () => {
    const open = reach();
    const closed = reach(pointKey(GATE));
    for (const s of stops) {
      const d = namedLocations[CART_DESTINATIONS[s.objectId]!]!.tile;
      expect(open.has(pointKey(d)), s.objectId).toBe(true);
      expect(closed.has(pointKey(d)), s.objectId).toBe(s.objectId !== 'cart_old_grove');
    }
  });

  it('keeps spawn and respawn outside the grove', () => {
    expect(inGrove(PLAYER_SPAWN.x, PLAYER_SPAWN.y)).toBe(false);
    expect(inGrove(RESPAWN_POINT.x, RESPAWN_POINT.y)).toBe(false);
  });
});
