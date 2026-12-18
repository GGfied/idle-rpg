/** A new click cancels whatever the player was doing (shared by every intent). */
import { stopGather } from '@core/skills';
import { stopAttack } from '@features/combat';
import { stopFishing } from '@features/skills/fishing';
import { cancelCooking } from '@app/game/cooking';
import { cancelLighting } from '@app/game/firemaking';
import type { GameState } from '@app/game/types';

export function cancelActions(state: GameState): GameState {
  return cancelCooking(
    cancelLighting({
      ...state,
      gathering: stopGather(state.gathering).state,
      fishing: stopFishing(state.fishing).state,
      combat: stopAttack(state.combat),
      pendingFishing: null,
      pendingCook: null,
      pendingInteraction: null,
      pendingFacility: null,
      pendingNpc: null,
      pendingGround: null,
      talk: null,
      bankOpen: false,
      openShopId: null,
      bankMode: 'full',
    }),
  );
}
