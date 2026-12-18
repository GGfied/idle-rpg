import type { CombatModifier, TickContext, TickResult } from '@core/contracts';
import { evaluateRequirement } from '@core/contracts';
import { err, ok } from '@core/utils';
import type { Result } from '@core/utils';
import { PRAYERS } from './data';
import { createPrayerPoints, drain } from './logic';
import type {
  ActivePrayersState,
  PrayerContext,
  PrayerDef,
  PrayerEvent,
  PrayerPointsState,
  ToggleFailure,
} from './types';

export const createActivePrayers = (): ActivePrayersState => ({ active: [], drainAcc: 0 });

export const getPrayer = (id: string): PrayerDef | undefined => PRAYERS.find((p) => p.id === id);

/** Requirement text and met flag for one prayer ("Requires Prayer 16 (you: 3)"). */
export function prayerRequirement(def: PrayerDef, level: number): { met: boolean; text: string } {
  const r = evaluateRequirement(
    { type: 'skillLevel', skill: 'prayer', level: def.level },
    { skillLevel: () => level, itemCount: () => 0, questDone: () => false, flag: () => false },
  );
  return { met: r.met, text: r.text };
}

/**
 * Switch a prayer on or off. Turning on needs the level and at least 1 point, and switches off
 * every other active prayer in the same conflict group. Turning off always works.
 */
export function togglePrayer(
  points: PrayerPointsState,
  state: ActivePrayersState,
  id: string,
  ctx: PrayerContext,
): Result<ActivePrayersState, ToggleFailure> {
  const def = getPrayer(id);
  if (!def) return err({ error: 'unknown', text: 'Unknown prayer' });
  if (state.active.includes(id)) {
    return ok({ ...state, active: state.active.filter((a) => a !== id) });
  }
  const req = prayerRequirement(def, ctx.level);
  if (!req.met) return err({ error: 'locked', text: req.text });
  if (points.current < 1) return err({ error: 'noPoints', text: 'You have no prayer points' });
  const kept = state.active.filter((a) => getPrayer(a)?.group !== def.group);
  return ok({ ...state, active: [...kept, id] });
}

/** Float slack so sums of exact fractions (1/60 x 60) land on whole points. */
const EPS = 1e-9;

/**
 * Drain points by the active prayers' rates, carrying the fraction. At 0 points every prayer
 * switches off (`prayersDepleted`). `prayerChanged` fires when the whole-point value changes.
 */
export function tickActivePrayers(
  points: PrayerPointsState,
  state: ActivePrayersState,
  _ctx: TickContext,
  max: number,
): TickResult<{ points: PrayerPointsState; prayers: ActivePrayersState }, PrayerEvent> {
  if (state.active.length === 0) {
    return {
      state: { points, prayers: state.drainAcc === 0 ? state : { ...state, drainAcc: 0 } },
      events: [],
    };
  }
  const rate = state.active.reduce((sum, id) => sum + (getPrayer(id)?.drainPerTick ?? 0), 0);
  const acc = state.drainAcc + rate;
  const whole = Math.floor(acc + EPS);
  const next = whole > 0 ? drain(points, whole, max) : points;
  const events: PrayerEvent[] = [];
  if (next.current !== points.current) {
    events.push({ type: 'prayerChanged', current: next.current, max });
  }
  if (next.current <= 0) {
    events.push({ type: 'prayersDepleted' });
    return { state: { points: next, prayers: createActivePrayers() }, events };
  }
  return {
    state: { points: next, prayers: { active: state.active, drainAcc: Math.max(0, acc - whole) } },
    events,
  };
}

/** Altar: refill to max (the Prayer level). `recharged` is false when already full (no events). */
export function rechargeAtAltar(
  points: PrayerPointsState,
  max: number,
): TickResult<PrayerPointsState, PrayerEvent> & { recharged: boolean } {
  const full = createPrayerPoints(max);
  if (full.current <= points.current) return { state: points, events: [], recharged: false };
  return {
    state: full,
    events: [
      { type: 'prayerRecharged', current: full.current },
      { type: 'prayerChanged', current: full.current, max: full.current },
    ],
    recharged: true,
  };
}

/** Modifiers of the active prayers, for the registry to pass to combat. */
export function activeModifiers(state: ActivePrayersState): CombatModifier[] {
  return state.active.flatMap((id) => {
    const def = getPrayer(id);
    return def ? [def.effect] : [];
  });
}
