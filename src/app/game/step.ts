import type { TickContext } from '@core/contracts';
import { runSystems } from '@core/engine';
import { CONTENT, SYSTEMS } from '@app/registry';
import type { AppEvent } from '@app/registry';
import { feedProgress } from '@app/game/progress';
import type { GameState } from '@app/game/types';

/** One 600 ms game tick: every registered system in order, then quests and achievements read what happened. Pure; all randomness is ctx.rng. */
export function step(state: GameState, ctx: TickContext): { state: GameState; events: AppEvent[] } {
  const r = runSystems(SYSTEMS, state, ctx);
  const events = [...r.events];
  return { state: feedProgress(state, r.state, events, CONTENT, ctx.tick), events };
}
