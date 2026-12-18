import { err, ok } from '@core/utils';
import type { Result } from '@core/utils';
import type {
  InputEvent,
  QuestContext,
  QuestDef,
  QuestEvent,
  QuestJournalEntry,
  QuestProgress,
  QuestsState,
  StepCondition,
} from './questTypes';

export const EMPTY_QUESTS: QuestsState = { quests: {}, questPoints: 0 };

export function createQuests(): QuestsState {
  return { quests: {}, questPoints: 0 };
}

export function questStatus(state: QuestsState, id: string): QuestProgress['status'] {
  return state.quests[id]?.status ?? 'notStarted';
}

/** Feed core's Requirement `quest` evaluator. */
export function questDone(state: QuestsState, id: string): boolean {
  return questStatus(state, id) === 'complete';
}

export type StartError = 'unknownQuest' | 'alreadyStarted' | 'requirementsUnmet';

export function startQuest(
  defs: readonly QuestDef[],
  state: QuestsState,
  questId: string,
  ctx: QuestContext,
): Result<{ state: QuestsState; events: QuestEvent[] }, StartError> {
  const def = defs.find((d) => d.id === questId);
  if (!def) return err('unknownQuest');
  if (questStatus(state, questId) !== 'notStarted') return err('alreadyStarted');
  if (!def.requirements.every((r) => ctx.evaluate(r).met)) return err('requirementsUnmet');
  const started: QuestsState = {
    ...state,
    quests: { ...state.quests, [questId]: { status: 'inProgress', step: 0, counters: {} } },
  };
  const res = applyEvents(defs, started, [], ctx);
  return ok({ state: res.state, events: [{ type: 'questStarted', questId }, ...res.events] });
}

function stateMet(c: StepCondition, ctx: QuestContext): boolean | undefined {
  switch (c.kind) {
    case 'hasItem':
      return ctx.itemCount(c.item) >= c.qty;
    case 'flag':
      return ctx.flag(c.flag);
    case 'skillLevel':
      return ctx.skillLevel(c.skill) >= c.level;
    default:
      return undefined;
  }
}

/** The event type + payload match + needed count a counted condition uses, or null for state conditions. */
function counted(
  c: StepCondition,
): { type: string; where: Record<string, unknown>; need: number } | null {
  if (c.kind === 'event') return { type: c.type, where: { ...c.where }, need: c.count };
  if (c.kind === 'talkedTo') return { type: 'npcTalkedTo', where: { npc: c.npc }, need: 1 };
  return null;
}

function matches(e: InputEvent, type: string, where: Record<string, unknown>): boolean {
  return e.type === type && Object.entries(where).every(([k, v]) => e[k] === v);
}

/**
 * Advance every in-progress quest from events and the current game state (pass [] to just re-check).
 * Completing a step moves to the next (state conditions of the next step are checked at once);
 * the last step completes the quest, adds quest points and emits `questCompleted` once.
 */
export function applyEvents(
  defs: readonly QuestDef[],
  state: QuestsState,
  events: readonly InputEvent[],
  ctx: QuestContext,
): { state: QuestsState; events: QuestEvent[] } {
  const out: QuestEvent[] = [];
  let quests = state.quests;
  let points = state.questPoints;
  for (const def of defs) {
    let p = quests[def.id];
    if (p?.status !== 'inProgress') continue;
    let pending = events;
    let counters = p.counters;
    let step = p.step;
    let status: QuestProgress['status'] = 'inProgress';
    while (status === 'inProgress') {
      const s = def.steps[step];
      if (!s) break;
      const c = counted(s.condition);
      let done: boolean;
      if (c) {
        const n = pending.filter((e) => matches(e, c.type, c.where)).length;
        const total = (counters[s.id] ?? 0) + n;
        counters = { ...counters, [s.id]: Math.min(total, c.need) };
        done = total >= c.need;
      } else {
        done = stateMet(s.condition, ctx) === true;
      }
      if (!done) break;
      out.push({ type: 'questStepCompleted', questId: def.id, stepId: s.id, step });
      step += 1;
      pending = []; // events count for one step only
      if (step >= def.steps.length) {
        status = 'complete';
        points += def.questPoints;
        out.push({ type: 'questCompleted', questId: def.id, reward: def.reward });
      }
    }
    p = { status, step: Math.min(step, Math.max(def.steps.length - 1, 0)), counters };
    quests = { ...quests, [def.id]: p };
  }
  if (quests === state.quests) return { state, events: out };
  return { state: { quests, questPoints: points }, events: out };
}

export function questJournal(
  defs: readonly QuestDef[],
  state: QuestsState,
  ctx: QuestContext,
): QuestJournalEntry[] {
  return defs.map((def) => {
    const status = questStatus(state, def.id);
    const unmet =
      status === 'notStarted'
        ? def.requirements.map((r) => ctx.evaluate(r)).filter((r) => !r.met)
        : [];
    const p = state.quests[def.id];
    const active = status === 'inProgress' ? def.steps[p?.step ?? 0] : undefined;
    let progress = '';
    if (active && p) {
      const c = counted(active.condition);
      const have = c ? ` (${p.counters[active.id] ?? 0}/${c.need})` : '';
      progress = `Step ${p.step + 1} of ${def.steps.length}${have}`;
    }
    return {
      id: def.id,
      name: def.name,
      description: def.description,
      difficulty: def.difficulty,
      questPoints: def.questPoints,
      status: unmet.length > 0 ? 'locked' : status,
      stepText: active?.journal ?? '',
      progressText: progress,
      requirementTexts: unmet.map((r) => r.text),
    };
  });
}

const STATUSES = ['notStarted', 'inProgress', 'complete'];

/** Validate an untrusted save value; unknown quests and bad fields are dropped or clamped. */
export function deserializeQuests(raw: unknown, defs: readonly QuestDef[]): QuestsState {
  if (typeof raw !== 'object' || raw === null) return createQuests();
  const rawQuests = (raw as { quests?: unknown }).quests;
  const quests: Record<string, QuestProgress> = {};
  if (typeof rawQuests === 'object' && rawQuests !== null) {
    for (const def of defs) {
      if (!Object.prototype.hasOwnProperty.call(rawQuests, def.id)) continue;
      const r = (rawQuests as Record<string, unknown>)[def.id];
      if (typeof r !== 'object' || r === null) continue;
      const { status, step, counters } = r as Record<string, unknown>;
      if (typeof status !== 'string' || !STATUSES.includes(status) || status === 'notStarted')
        continue;
      const last = Math.max(def.steps.length - 1, 0);
      const stepN =
        typeof step === 'number' && Number.isInteger(step) ? Math.min(Math.max(step, 0), last) : 0;
      const clean: Record<string, number> = {};
      if (typeof counters === 'object' && counters !== null) {
        for (const s of def.steps) {
          const v = Object.prototype.hasOwnProperty.call(counters, s.id)
            ? (counters as Record<string, unknown>)[s.id]
            : undefined;
          if (typeof v === 'number' && Number.isInteger(v) && v > 0)
            clean[s.id] = Math.min(v, 1_000_000);
        }
      }
      quests[def.id] = { status: status as QuestProgress['status'], step: stepN, counters: clean };
    }
  }
  // Points are derived from completed quests, never trusted from the save.
  const questPoints = defs.reduce(
    (n, d) => n + (quests[d.id]?.status === 'complete' ? d.questPoints : 0),
    0,
  );
  return { quests, questPoints };
}

/** The save slice: plain JSON, identical to the state. */
export function serializeQuests(state: QuestsState): QuestsState {
  return JSON.parse(JSON.stringify(state)) as QuestsState;
}
