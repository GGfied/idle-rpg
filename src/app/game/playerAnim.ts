/** What the player is doing this frame, derived once for 2D and 3D from plain game state. */
import { getMethod } from '@features/skills/fishing';
import { playerAnimInput } from '@app/scenes/animInput';
import type { PlayerAnimInput } from '@app/scenes/animInput';
import { CONTENT } from '@app/registry';
import { playerAction } from '@app/game/playerAction';
import type { GameState } from '@app/game/types';

type AnimGame = Pick<GameState, 'gathering' | 'fishing' | 'firemaking' | 'cooking' | 'smithing'>;

/** Moving / gathering / tool kind (gather, fishing method, or lighting/cooking) for the animators. */
export function playerAnimFor(g: AnimGame, moving: boolean): PlayerAnimInput {
  const session = g.gathering.session;
  const fish = g.fishing.session;
  return playerAnimInput({
    moving,
    gathering: session !== null,
    gatherToolKind: session ? CONTENT.gatherDefs.get(session.defId)?.toolKind : undefined,
    fishing: fish !== null,
    fishToolKind: fish ? getMethod(fish.defId, fish.method)?.def.toolKind : undefined,
    fireAction: playerAction(g),
  });
}
