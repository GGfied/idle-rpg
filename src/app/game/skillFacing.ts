/** The tile the player faces while skilling (tree, rock, fishing spot, fire, range, furnace, anvil). Shared by 2D and 3D. */
import type { Tile } from '@core/contracts';
import { spotTile } from '@app/game/fishingSpots';
import { gatherNode } from '@app/game/gatherNode';
import type { Content } from '@app/registry';
import type { GameState } from '@app/game/types';

type FacingGame = Pick<
  GameState,
  'gathering' | 'fishing' | 'cooking' | 'firemaking' | 'smithing' | 'movement'
>;

/**
 * The target of the current gathering/production action, or null when idle or when the player stands
 * on it. Read straight off the session state, so it clears itself when the action ends or the player walks off.
 */
export function skillTarget(g: FacingGame, content: Content): Tile | null {
  const gather = g.gathering.session;
  const fish = g.fishing.session;
  const spot = fish ? content.fishingSpots.get(fish.spotId) : undefined;
  const cookId = g.cooking.session?.objectId;
  const smithId = g.smithing.session?.objectId;
  const at =
    (gather ? gatherNode(content, gather.nodeId) : undefined) ??
    (spot ? spotTile(spot, g.fishing) : undefined) ??
    (cookId
      ? (g.firemaking.fires.find((f) => f.id === cookId)?.tile ?? content.objects.get(cookId))
      : undefined) ??
    g.firemaking.lighting?.tile ??
    (smithId ? content.objects.get(smithId) : undefined);
  const p = g.movement.position;
  return at && (at.x !== p.x || at.y !== p.y) ? { x: at.x, y: at.y } : null;
}
