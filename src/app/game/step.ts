import type { TickContext } from '@core/contracts';
import { runSystems } from '@core/engine';
import { CONTENT, SYSTEMS } from '@app/registry';
import type { AppEvent } from '@app/registry';
import { questInputs, syncQuests } from '@app/game/quests';
import type { GameState } from '@app/game/types';

/** One 600 ms game tick: every registered system in order, then quests read what happened. Pure; all randomness is ctx.rng. */
export function step(state: GameState, ctx: TickContext): { state: GameState; events: AppEvent[] } {
  const r = runSystems(SYSTEMS, state, ctx);
  const events = [...r.events];
  const next = syncQuests(r.state, CONTENT, questInputs(state, r.state, r.events, CONTENT), events);
  return { state: next, events };
}
