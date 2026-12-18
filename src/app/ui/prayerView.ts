import type { PrayerDef } from '@features/skills/prayer';
import { prayerRequirement } from '@features/skills/prayer';

export interface PrayerRow {
  id: string;
  name: string;
  description: string;
  level: number;
  active: boolean;
  locked: boolean;
  /** Requirement text when locked, else ''. */
  requirement: string;
}

/** Pure row model for the prayer grid: locked state and requirement text come from the prayer feature. */
export function prayerRows(
  defs: readonly PrayerDef[],
  level: number,
  active: readonly string[],
): PrayerRow[] {
  return defs.map((d) => {
    const req = prayerRequirement(d, level);
    return {
      id: d.id,
      name: d.name,
      description: d.description,
      level: d.level,
      active: active.includes(d.id),
      locked: !req.met,
      requirement: req.met ? '' : req.text,
    };
  });
}

export type QuickPrayerAction =
  | { kind: 'off'; remembered: string[] }
  | { kind: 'restore'; ids: string[]; remembered: string[] }
  | { kind: 'openPanel'; remembered: string[] };

/**
 * Prayer orb tap: anything active -> remember the set and switch off; nothing active but a
 * remembered set -> switch it back on; no history -> open the Prayer panel.
 */
export function quickPrayerTap(
  active: readonly string[],
  remembered: readonly string[],
): QuickPrayerAction {
  if (active.length > 0) return { kind: 'off', remembered: [...active] };
  if (remembered.length > 0)
    return { kind: 'restore', ids: [...remembered], remembered: [...remembered] };
  return { kind: 'openPanel', remembered: [] };
}
