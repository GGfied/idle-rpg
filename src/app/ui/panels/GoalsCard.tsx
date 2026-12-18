import { useState } from 'react';
import type { Goal } from '@features/tutorial';
import { useApp } from '@app/ui/context';
import { goalsMinimized } from '@app/ui/goalsPrefs';
import { GoalsCardView } from '@app/ui/components/GoalsCardView';

/**
 * TODO(persistence): Preferences.hud needs `goalsCard: boolean` (default true) and `goalsMinimized: boolean`
 * (default false); until then setPref rejects them and the card behaves as shown/expanded.
 * TODO(integrator): the store must expose these (selectors are guarded, nothing crashes before then).
 *   s.goals: Goal[]                 nextGoals(ctx, { state }) (<= 3, best first; memoised, recompute on
 *                                   quest/level/achievement events or pin/dismiss, not every tick)
 *   s.pinGoal(id): void             pinGoal(state, id) then persist
 *   s.dismissGoal(id): void         dismissGoal(state, id) then persist
 *   s.focusHint(target: string): void   target is an npc id / object kind / location id / panel tab;
 *                                   integrator maps it to a minimap ping or opens the tab
 */
interface GoalsSlice {
  goals?: Goal[];
  pinGoal?: (id: string) => void;
  dismissGoal?: (id: string) => void;
  focusHint?: (target: string) => void;
}
const NONE: Goal[] = [];
const slice = (s: unknown): GoalsSlice => s as GoalsSlice;

export function GoalsCard() {
  const goals = useApp((s) => slice(s).goals ?? NONE);
  const pin = useApp((s) => slice(s).pinGoal);
  const dismiss = useApp((s) => slice(s).dismissGoal);
  const hint = useApp((s) => slice(s).focusHint);
  const minimized = useApp((s) => goalsMinimized(s.prefs.hud));
  const setPref = useApp((s) => s.setPref);
  const [expanded, setExpanded] = useState(false);
  return (
    <GoalsCardView
      goals={goals}
      expanded={expanded}
      onToggle={() => setExpanded(!expanded)}
      onHint={(t) => hint?.(t)}
      onPin={(id) => pin?.(id)}
      onDismiss={(id) => dismiss?.(id)}
      minimized={minimized}
      onMinimize={() => setPref({ hud: { goalsMinimized: true } } as never)}
      onRestore={() => setPref({ hud: { goalsMinimized: false } } as never)}
    />
  );
}
