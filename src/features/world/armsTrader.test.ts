import { describe, expect, it } from 'vitest';
import { neighbors, pointKey } from '@core/utils';
import {
  PLAYER_SPAWN,
  WORLD_NPC_SPAWNS,
  WORLD_OBJECT_SPAWNS,
  createWorldCollisionGrid,
  zoneTiles,
} from './index';
import { WORLD_DEF } from './logic';

const grid = createWorldCollisionGrid();
const spawn = WORLD_NPC_SPAWNS.find((n) => n.npcId === 'arms_trader');

describe('arms_trader spawn', () => {
  it('exists once, standing still', () => {
    expect(WORLD_NPC_SPAWNS.filter((n) => n.npcId === 'arms_trader')).toHaveLength(1);
    expect(spawn?.wanderRadius).toBe(0);
  });

  it('is on a walkable, reachable, non-path tile with a free adjacent tile', () => {
    const { x, y } = spawn!;
    expect(grid.isWalkable(x, y)).toBe(true);
    expect(WORLD_DEF.terrainAt(x, y)).not.toBe('path');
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
    const free = neighbors({ x, y }).filter(
      (n) =>
        seen.has(pointKey(n)) &&
        !WORLD_NPC_SPAWNS.some((o) => o.x === n.x && o.y === n.y) &&
        !WORLD_OBJECT_SPAWNS.some((o) => o.x === n.x && o.y === n.y),
    );
    expect(free.length).toBeGreaterThanOrEqual(2);
  });

  it('keeps >= 6 tiles from every aggressive zone', () => {
    for (const id of ['spider_cellar', 'wolf_hills', 'bandit_camp', 'skeleton_crypt'])
      for (const z of zoneTiles(id))
        expect(Math.max(Math.abs(z.x - spawn!.x), Math.abs(z.y - spawn!.y))).toBeGreaterThanOrEqual(
          6,
        );
  });
});
