import type { QuestStatus, Requirement } from './types';

/** Narrow read-only view of the game that requirements are checked against. */
export interface RequirementContext {
  skillLevel(skillId: string): number;
  itemCount(itemId: string): number;
  questDone(questId: string): boolean;
  flag(flagId: string): boolean;
  /** Optional; when missing, `questDone` decides: complete or notStarted. */
  questStatus?(questId: string): QuestStatus;
  /** Optional; missing → 0. */
  questPoints?(): number;
  /** Optional; missing → 0. */
  totalLevel?(): number;
  /** Display name for an id; defaults to the id in Title case ("oak_logs" -> "Oak logs"). */
  name?(kind: 'skill' | 'item' | 'quest' | 'flag', id: string): string;
}

export interface RequirementResult {
  met: boolean;
  /** Plain text for the UI, e.g. "Requires Woodcutting 15 (you: 5)". */
  text: string;
  /** The player's current value; absent for hidden unmet requirements. */
  current?: number | string;
  /** The needed amount for numeric kinds (skillLevel, item, questPoints, totalLevel). */
  target?: number;
}

function titleCase(id: string): string {
  const spaced = id.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** The one generic requirement evaluator: met/unmet, the reason text and the current value. */
export function evaluateRequirement(req: Requirement, ctx: RequirementContext): RequirementResult {
  const name = (kind: 'skill' | 'item' | 'quest' | 'flag', id: string): string =>
    ctx.name?.(kind, id) ?? titleCase(id);
  let met: boolean;
  let current: number | string;
  let text: string;
  let target: number | undefined;
  switch (req.type) {
    case 'skillLevel':
      current = ctx.skillLevel(req.skill);
      met = current >= req.level;
      target = req.level;
      text = `Requires ${name('skill', req.skill)} ${req.level} (you: ${current})`;
      break;
    case 'item': {
      const need = req.count ?? 1;
      current = ctx.itemCount(req.itemId);
      met = current >= need;
      target = need;
      text = `Requires ${need} ${name('item', req.itemId)} (you: ${current})`;
      break;
    }
    case 'quest':
      met = ctx.questDone(req.questId);
      current = met ? 'complete' : 'not complete';
      text = `Requires ${name('quest', req.questId)} (you: ${current})`;
      break;
    case 'questStatus': {
      const status: QuestStatus =
        ctx.questStatus?.(req.questId) ?? (ctx.questDone(req.questId) ? 'complete' : 'notStarted');
      const label = req.label ?? name('quest', req.questId);
      met = status === req.status;
      current = status;
      const want = { notStarted: 'not started', inProgress: 'started', complete: 'complete' }[
        req.status
      ];
      text = `Requires the quest ${label} to be ${want}`;
      break;
    }
    case 'questPoints':
      current = ctx.questPoints?.() ?? 0;
      met = current >= req.points;
      target = req.points;
      text = `Requires ${req.points} Quest Points (you: ${current})`;
      break;
    case 'totalLevel':
      current = ctx.totalLevel?.() ?? 0;
      met = current >= req.level;
      target = req.level;
      text = `Requires total level ${req.level} (you: ${current})`;
      break;
    case 'flag':
      met = ctx.flag(req.flag);
      current = met ? 'yes' : 'no';
      text = `Requires ${name('flag', req.flag)} (you: ${current})`;
      break;
  }
  if (req.hidden && !met) return { met, text: req.hint ?? '???' };
  return target === undefined ? { met, text, current } : { met, text, current, target };
}
