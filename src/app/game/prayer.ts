/** Prayer glue: toggles, altar and the on/off events (the rules live in @features/skills/prayer). */
import type { GameEvent } from '@core/contracts';
import { getLevel } from '@core/progression';
import { ALTAR_MESSAGES } from '@features/facilities';
import {
  createActivePrayers,
  getPrayer,
  rechargeAtAltar,
  togglePrayer,
} from '@features/skills/prayer';
import type { ActivePrayersState } from '@features/skills/prayer';
import { addChat, addImportantChat } from '@app/game/chat';
import type { AppEvent } from '@app/registry';
import type { GameState } from '@app/game/types';

/** Emitted for the audio when a prayer switches on or off (the engine emits nothing for toggles). */
export interface PrayerToggleEvent extends GameEvent {
  type: 'prayerActivated' | 'prayerDeactivated';
  id: string;
}

export const OUT_OF_PRAYER = 'You have run out of prayer points.';

const level = (g: GameState): number => getLevel(g.progression, 'prayer');

/** One on/off event per id that differs between the two sets. */
export function toggleEvents(
  before: readonly string[],
  after: readonly string[],
): PrayerToggleEvent[] {
  return [
    ...before
      .filter((id) => !after.includes(id))
      .map((id): PrayerToggleEvent => ({ type: 'prayerDeactivated', id })),
    ...after
      .filter((id) => !before.includes(id))
      .map((id): PrayerToggleEvent => ({ type: 'prayerActivated', id })),
  ];
}

/** Swap the active set, emitting the events for what changed. */
export function withActive(g: GameState, next: ActivePrayersState, out: AppEvent[]): GameState {
  if (next === g.activePrayers) return g;
  out.push(...toggleEvents(g.activePrayers.active, next.active));
  return { ...g, activePrayers: next };
}

/** Turn every prayer off (death, depletion). */
export const clearPrayers = (g: GameState, out: AppEvent[]): GameState =>
  withActive(g, createActivePrayers(), out);

/** Toggle one prayer; a refusal says why in chat. */
export function togglePrayerIntent(
  g: GameState,
  id: string,
  out: AppEvent[],
): { state: GameState; ok: boolean; text?: string } {
  const r = togglePrayer(g.prayer, g.activePrayers, id, { level: level(g) });
  if (!r.ok) return { state: addImportantChat(g, r.error.text), ok: false, text: r.error.text };
  return { state: withActive(g, r.value, out), ok: true };
}

/** Replace the active set with `ids` ([] = all off). Locked or unaffordable ids are skipped with a chat line. */
export function setPrayersIntent(g: GameState, ids: readonly string[], out: AppEvent[]): GameState {
  let s = withActive(g, createActivePrayers(), out);
  for (const id of ids) {
    const r = togglePrayer(s.prayer, s.activePrayers, id, { level: level(s) });
    if (r.ok) s = withActive(s, r.value, out);
    else s = addImportantChat(s, `${getPrayer(id)?.name ?? id}: ${r.error.text}`);
  }
  return s;
}

/** Emitted on every Pray-at (even when already full) so quests can count it. */
export interface AltarPrayedEvent extends GameEvent {
  type: 'altarPrayed';
}

/** Pray-at on the altar: refill prayer points to the Prayer level. */
export function prayAtAltar(g: GameState, out: AppEvent[]): GameState {
  const r = rechargeAtAltar(g.prayer, level(g));
  out.push(...r.events, { type: 'altarPrayed' } as AltarPrayedEvent as AppEvent);
  return addChat(
    r.recharged ? { ...g, prayer: r.state } : g,
    r.recharged ? ALTAR_MESSAGES.recharged : ALTAR_MESSAGES.alreadyFull,
  );
}
