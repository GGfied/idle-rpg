export type DialogueKeyAction =
  { type: 'advance' } | { type: 'choose'; index: number } | { type: 'close' };

interface KeyChoice {
  locked: boolean;
  hidden?: boolean;
  /** Original index in the story node; falls back to list position when absent. */
  index?: number;
}
interface KeyView {
  choices: readonly KeyChoice[];
}

/** Choices to show, each paired with the original index to advance with (never the filtered position). */
export function visibleChoices<T extends KeyChoice>(
  choices: readonly T[],
): { choice: T; index: number }[] {
  return choices.flatMap((choice, pos) =>
    choice.hidden ? [] : [{ choice, index: choice.index ?? pos }],
  );
}

/**
 * Maps a key press to a dialogue intent. Say node: Space/Enter advance. Choice node: 1-9 pick the
 * matching choice (locked or missing ones do nothing). Escape always closes.
 */
export function dialogueKeyAction(key: string, view: KeyView): DialogueKeyAction | null {
  if (key === 'Escape') return { type: 'close' };
  const isChoice = view.choices.length > 0;
  if (!isChoice) return key === ' ' || key === 'Enter' ? { type: 'advance' } : null;
  if (!/^[1-9]$/.test(key)) return null;
  const entry = visibleChoices(view.choices)[Number(key) - 1];
  return entry && !entry.choice.locked ? { type: 'choose', index: entry.index } : null;
}

/** Whether a tap on the panel itself advances (only say nodes; choices use their buttons). */
export const tapAdvances = (view: KeyView): boolean => view.choices.length === 0;
