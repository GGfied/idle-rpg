import { describe, expect, it } from 'vitest';
import { chebyshev, neighbors, pointKey } from '@core/utils';
import { PLAYER_SPAWN, WORLD_NPC_SPAWNS } from './data';
import { WORLD_ROCKS, createWorldCollisionGrid } from './logic';

const grid = createWorldCollisionGrid();
const reach = new Set([pointKey(PLAYER_SPAWN)]);
const queue = [PLAYER_SPAWN];
while (queue.length) {
  const cur = queue.shift()!;
  for (const n of neighbors(cur)) {
    if (grid.isWalkable(n.x, n.y) && !reach.has(pointKey(n))) {
      reach.add(pointKey(n));
      queue.push(n);
    }
  }
}

const IDS = ['village_guide', 'guild_clerk', 'quarry_foreman'];

describe('tutorial NPC spawns', () => {
  for (const id of IDS) {
    it(`${id} is spawned once, on a walkable tile reachable from the player spawn`, () => {
      const spawns = WORLD_NPC_SPAWNS.filter((s) => s.npcId === id);
      expect(spawns).toHaveLength(1);
      const { x, y } = spawns[0]!;
      expect(grid.isWalkable(x, y)).toBe(true);
      expect(reach.has(pointKey({ x, y }))).toBe(true);
      expect(WORLD_ROCKS.some((r) => r.x === x && r.y === y)).toBe(false);
    });
  }

  it('the guide stands within 6 tiles of the player spawn', () => {
    const g = WORLD_NPC_SPAWNS.find((s) => s.npcId === 'village_guide')!;
    expect(chebyshev(g, PLAYER_SPAWN)).toBeLessThanOrEqual(6);
  });

  it('the foreman is beside the quarry rocks', () => {
    const f = WORLD_NPC_SPAWNS.find((s) => s.npcId === 'quarry_foreman')!;
    expect(WORLD_ROCKS.some((r) => chebyshev(r, f) <= 3)).toBe(true);
  });
});
