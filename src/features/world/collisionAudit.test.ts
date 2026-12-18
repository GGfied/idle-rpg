import { describe, expect, it } from 'vitest';
import { neighbors, pointKey } from '@core/utils';
import { BUILDINGS, FISHING_SPOTS, PLAYER_SPAWN, namedLocations } from './data';
import { WORLD_DEF, WORLD_ROCKS, WORLD_TREES } from './logic';

const blocked = (x: number, y: number): boolean => WORLD_DEF.collisionAt(x, y);

/** Flood fill over walkable tiles from the player spawn. */
function reachable(): Set<string> {
  const seen = new Set<string>([pointKey(PLAYER_SPAWN)]);
  const queue = [PLAYER_SPAWN];
  while (queue.length > 0) {
    const cur = queue.pop()!;
    for (const n of neighbors(cur)) {
      const k = pointKey(n);
      if (seen.has(k) || blocked(n.x, n.y)) continue;
      seen.add(k);
      queue.push(n);
    }
  }
  return seen;
}

describe('collision matches what is drawn', () => {
  it('blocks every tree, rock, and non-npc placement', () => {
    for (const s of WORLD_DEF.spawns) {
      if (s.type === 'npc') continue;
      // The gate is walkable data; the app blocks it while locked.
      expect(blocked(s.x, s.y), `${s.type} ${s.id}`).toBe(s.ref !== 'qp_gate');
    }
    expect(WORLD_TREES.length).toBeGreaterThan(0);
    for (const t of [...WORLD_TREES, ...WORLD_ROCKS])
      expect(blocked(t.x, t.y), t.nodeId).toBe(true);
  });

  it('blocks every fishing-spot tile (water)', () => {
    for (const f of FISHING_SPOTS)
      for (const t of f.tiles) {
        expect(WORLD_DEF.terrainAt(t.x, t.y), f.spotId).toBe('water');
        expect(blocked(t.x, t.y), f.spotId).toBe(true);
      }
  });

  it('blocks all water and wall terrain, and leaves bridges walkable', () => {
    for (let y = 0; y < WORLD_DEF.heightTiles; y++)
      for (let x = 0; x < WORLD_DEF.widthTiles; x++) {
        const k = WORLD_DEF.terrainAt(x, y);
        if (k === 'water' || k === 'wall') expect(blocked(x, y), `${k} ${x},${y}`).toBe(true);
        if (k === 'bridge' || k === 'path') expect(blocked(x, y), `${k} ${x},${y}`).toBe(false);
      }
  });

  it('blocks the world edge and out-of-bounds', () => {
    expect(blocked(-1, 0)).toBe(true);
    expect(blocked(0, -1)).toBe(true);
    expect(blocked(WORLD_DEF.widthTiles, 0)).toBe(true);
    expect(blocked(0, WORLD_DEF.heightTiles)).toBe(true);
  });

  it('building footprints: edge tiles are walls except doors; doors open to a reachable outside tile', () => {
    const reach = reachable();
    for (const b of BUILDINGS) {
      const { x, y, w, h } = b.rect;
      const doors = new Set(b.doors.map(pointKey));
      for (let ty = y; ty < y + h; ty++)
        for (let tx = x; tx < x + w; tx++) {
          const edge = tx === x || ty === y || tx === x + w - 1 || ty === y + h - 1;
          if (!edge) continue;
          const isDoor = doors.has(pointKey({ x: tx, y: ty }));
          expect(blocked(tx, ty), `${b.id} ${tx},${ty}`).toBe(!isDoor);
        }
      for (const d of b.doors) {
        expect(blocked(d.x, d.y), `${b.id} door`).toBe(false);
        // Outside neighbour: the one outside the rect.
        const outside = neighbors(d).filter(
          (n) => n.x < x || n.y < y || n.x >= x + w || n.y >= y + h,
        );
        expect(outside.length, `${b.id} door faces out`).toBe(1);
        const o = outside[0]!;
        expect(blocked(o.x, o.y), `${b.id} front`).toBe(false);
        expect(reach.has(pointKey(o)), `${b.id} front reachable`).toBe(true);
      }
    }
  });

  it('every named location is walkable', () => {
    for (const l of Object.values(namedLocations))
      expect(blocked(l.tile.x, l.tile.y), l.id).toBe(false);
  });
});
