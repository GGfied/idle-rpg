import { SKILLS, applyXpGranted } from '@core/progression';
import type { ProgressionEvent } from '@core/progression';
import type { AppEvent } from '@app/registry';
import { addImportantChat } from '@app/game/chat';
import type { GameState } from '@app/game/types';

const skillName = (id: string): string => SKILLS.find((s) => s.id === id)?.name ?? id;

function levelUpLine(p: ProgressionEvent): string[] {
  return p.type === 'levelUp'
    ? [
        `Congratulations, you've just advanced your ${skillName(p.skill)} level. You are now level ${p.level}.`,
      ]
    : [];
}

/** Add xp to a skill; level-ups become events and chat lines. Shared by every skill's event applier and quest rewards. */
export function grantXp(
  state: GameState,
  skill: string,
  amount: number,
  out: AppEvent[],
): GameState {
  const r = applyXpGranted(state.progression, skill, amount);
  out.push(...r.events);
  const next: GameState = { ...state, progression: r.state };
  return addImportantChat(next, ...r.events.flatMap((p) => levelUpLine(p)));
}
