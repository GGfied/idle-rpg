import { useRef, useState } from 'react';
import { getLevel } from '@core/progression';
import { PRAYERS } from '@features/skills/prayer';
import { useApp } from '@app/ui/context';
import { PrayerView } from '@app/ui/components/PrayerView';
import { prayerRows } from '@app/ui/prayerView';

/**
 * TODO(integrator): the store must expose these (selectors are guarded, nothing crashes before then).
 *   s.game.activePrayers: { active: string[] }   (ActivePrayersState)
 *   s.game.prayer.current: number                 (already exists)
 *   prayer level: getLevel(s.game.progression, 'prayer') (already exists)
 *   s.togglePrayer(id): { ok: boolean; text?: string } | void
 *       runs togglePrayer(points, state, id, {level}); on failure returns / says the failure text
 *   s.setPrayers(ids: string[]): void   (quick toggle: replace the active set; [] = all off)
 */
export interface PrayerSlice {
  game: { activePrayers?: { active: string[] } };
  togglePrayer?: (id: string) => { ok: boolean; text?: string } | void;
  setPrayers?: (ids: string[]) => void;
}
const NONE: string[] = [];
export const slice = (s: unknown): PrayerSlice => s as PrayerSlice;
export const useActivePrayers = (): string[] =>
  useApp((s) => slice(s).game.activePrayers?.active ?? NONE);

export function PrayerPanel() {
  const active = useActivePrayers();
  const points = useApp((s) => s.game.prayer.current);
  const level = useApp((s) => getLevel(s.game.progression, 'prayer'));
  const toggle = useApp((s) => slice(s).togglePrayer);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [flash, setFlash] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rows = prayerRows(PRAYERS, level, active);
  const showFlash = (text: string) => {
    setFlash(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(''), 3000);
  };
  return (
    <PrayerView
      rows={rows}
      points={points}
      max={level}
      focusId={focusId}
      flash={flash}
      onFocus={setFocusId}
      onTap={(id) => {
        setFocusId(id);
        const row = rows.find((r) => r.id === id);
        if (row?.locked) return showFlash(row.requirement);
        setFlash('');
        const res = toggle?.(id);
        if (res && !res.ok && res.text) showFlash(res.text);
      }}
    />
  );
}
