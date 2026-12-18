import { occupiedFromSet } from '@features/movement';
import type { OccupiedFn } from '@features/movement';
import { optionsFor, requirementsFor } from '@features/facilities';
import { PASSABLE_OBJECT_KINDS } from '@features/world';
import type { Content } from '@app/registry';
import { meets } from '@app/game/requirements';
import type { GameState } from '@app/game/types';

/** Tiles of every standing NPC (static for now, but read from content so moving NPCs just work). */
export const npcTiles = (content: Content): { x: number; y: number }[] =>
  [...content.npcs.values()].map((n) => ({ x: n.x, y: n.y }));

/**
 * Gates (passable in the world data) whose first option's requirements the player does not meet yet:
 * their tile is a wall until then. The requirement comes from facilities data, never a number here.
 */
export function lockedGateTiles(state: GameState, content: Content): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const o of content.objects.values()) {
    if (!PASSABLE_OBJECT_KINDS.includes(o.kind)) continue;
    const first = optionsFor(o.kind)[0];
    if (first && requirementsFor(o.kind, first.id).some((r) => !meets(state, r))) out.push(o);
  }
  return out;
}

/**
 * ONE occupancy view for the tick and for every path the app plans: all live monsters + NPCs, plus
 * locked gates. The player's own tile is never in it (they are the one moving).
 */
export function occupancyFor(state: GameState, content: Content): OccupiedFn {
  const w = content.grid.width;
  const keys = new Set<number>();
  for (const n of content.npcs.values()) keys.add(n.y * w + n.x);
  for (const m of Object.values(state.monsters.instances)) {
    if (m.mode !== 'dead') keys.add(m.pos.y * w + m.pos.x);
  }
  for (const g of lockedGateTiles(state, content)) keys.add(g.y * w + g.x);
  return occupiedFromSet(keys, w);
}
