import { questStatus } from './quests';
import type { QuestContext, QuestDef, QuestsState } from './questTypes';

export type NpcMarker = 'available' | 'handIn';

/**
 * Quest markers per npc id: 'handIn' where an in-progress quest's current step is a talk
 * (or a flag set through the giver's dialogue); 'available' where a not-started quest with
 * met requirements is offered. handIn wins over available.
 */
export function npcQuestMarkers(
  defs: readonly QuestDef[],
  state: QuestsState,
  ctx: QuestContext,
): Record<string, NpcMarker> {
  const out: Record<string, NpcMarker> = {};
  for (const def of defs) {
    const status = questStatus(state, def.id);
    if (status === 'inProgress') {
      const c = def.steps[state.quests[def.id]?.step ?? 0]?.condition;
      if (c?.kind === 'talkedTo') out[c.npc] = 'handIn';
      else if (c?.kind === 'flag' && !ctx.flag(c.flag)) out[def.startNpc] = 'handIn';
    } else if (status === 'notStarted' && def.requirements.every((r) => ctx.evaluate(r).met)) {
      out[def.startNpc] ??= 'available';
    }
  }
  return out;
}
