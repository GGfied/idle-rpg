import { occupiedFromSet } from '@features/movement';
import type { OccupiedFn } from '@features/movement';
import type { Content } from '@app/registry';
import type { GameState } from '@app/game/types';

/** Tiles of every standing NPC (static for now, but read from content so moving NPCs just work). */
export const npcTiles = (content: Content): { x: number; y: number }[] =>
  [...content.npcs.values()].map((n) => ({ x: n.x, y: n.y }));

/**
 * ONE occupancy view for the tick and for every path the app plans: all live monsters + NPCs.
 * The player's own tile is never in it (they are the one moving).
 */
export function occupancyFor(state: GameState, content: Content): OccupiedFn {
  const w = content.grid.width;
  const keys = new Set<number>();
  for (const n of content.npcs.values()) keys.add(n.y * w + n.x);
  for (const m of Object.values(state.monsters.instances)) {
    if (m.mode !== 'dead') keys.add(m.pos.y * w + m.pos.x);
  }
  return occupiedFromSet(keys, w);
}
