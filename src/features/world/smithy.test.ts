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
const reach = (() => {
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
  return seen;
})();
const brannoc = WORLD_NPC_SPAWNS.find((n) => n.npcId === 'arms_trader')!;

describe('Willowbrook smithy', () => {
  for (const [id, kind] of [
    ['village_furnace', 'furnace'],
    ['village_anvil', 'anvil'],
  ] as const) {
    describe(id, () => {
      const o = WORLD_OBJECT_SPAWNS.find((s) => s.objectId === id);
      it('exists once with the right kind, blocking, off the path', () => {
        expect(WORLD_OBJECT_SPAWNS.filter((s) => s.objectId === id)).toHaveLength(1);
        expect(o?.kind).toBe(kind);
        expect(grid.isWalkable(o!.x, o!.y)).toBe(false);
        expect(WORLD_DEF.terrainAt(o!.x, o!.y)).not.toBe('path');
      });
      it('has a free reachable orthogonal stand tile', () => {
        const free = neighbors({ x: o!.x, y: o!.y }).filter((n) => reach.has(pointKey(n)));
        expect(free.length).toBeGreaterThanOrEqual(1);
      });
      it('keeps >= 6 tiles from aggressive zones', () => {
        for (const z of ['spider_cellar', 'wolf_hills', 'bandit_camp', 'skeleton_crypt'])
          for (const t of zoneTiles(z))
            expect(Math.max(Math.abs(t.x - o!.x), Math.abs(t.y - o!.y))).toBeGreaterThanOrEqual(6);
      });
    });
  }
  it('leaves Brannoc reachable from all four sides', () => {
    const free = neighbors({ x: brannoc.x, y: brannoc.y }).filter((n) => reach.has(pointKey(n)));
    expect(free.length).toBe(4);
  });
});
