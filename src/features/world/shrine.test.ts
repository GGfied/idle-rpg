import { describe, expect, it } from 'vitest';
import { neighbors, pointKey } from '@core/utils';
import {
  PLAYER_SPAWN,
  WORLD_OBJECT_SPAWNS,
  createWorldCollisionGrid,
  namedLocations,
} from './index';

const grid = createWorldCollisionGrid();
const altar = WORLD_OBJECT_SPAWNS.find((o) => o.objectId === 'village_altar')!;
const open = neighbors(altar).filter((n) => grid.isWalkable(n.x, n.y));

describe('Willowbrook shrine altar', () => {
  it('is an altar that blocks its own tile', () => {
    expect(altar.kind).toBe('altar');
    expect(grid.isWalkable(altar.x, altar.y)).toBe(false);
  });

  it('has free neighbours and is reachable from the player spawn', () => {
    expect(open.length).toBeGreaterThanOrEqual(3);
    const seen = new Set([pointKey(PLAYER_SPAWN)]);
    const queue = [PLAYER_SPAWN];
    while (queue.length) {
      const cur = queue.shift()!;
      for (const n of neighbors(cur))
        if (grid.isWalkable(n.x, n.y) && !seen.has(pointKey(n))) {
          seen.add(pointKey(n));
          queue.push(n);
        }
    }
    expect(open.some((n) => seen.has(pointKey(n)))).toBe(true);
  });

  it('registers a walkable shrine location beside the altar', () => {
    const l = namedLocations.shrine!;
    expect(l.name).toContain('Shrine');
    expect(grid.isWalkable(l.tile.x, l.tile.y)).toBe(true);
    expect(Math.abs(l.tile.x - altar.x) + Math.abs(l.tile.y - altar.y)).toBe(1);
  });
});
