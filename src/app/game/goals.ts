/** Glue: builds the goals tracker's context from the journal, achievements and unlock data the app already has. */
import { SKILLS, getLevel } from '@core/progression';
import { ACHIEVEMENT_DEFS, achievementList } from '@features/achievements';
import type { AchievementList } from '@features/achievements';
import { QP_UNLOCKS } from '@features/economy';
import { getNpcDef } from '@features/npc';
import { QUESTS } from '@features/story';
import type { QuestJournalEntry } from '@features/story';
import { nextGoals } from '@features/tutorial';
import type { Goal, GoalContext } from '@features/tutorial';
import { achievementCtx } from '@app/game/progress';
import { skillUnlocks } from '@app/game/skillUnlocks';
import type { GameState } from '@app/game/types';

export type AchievementsView = AchievementList & { titles: string[]; selectedTitle: string | null };

/** The achievements list plus the title state, for the Achievements tab. */
export function achievementsViewOf(game: GameState): AchievementsView {
  return {
    ...achievementList(ACHIEVEMENT_DEFS, game.achievements, achievementCtx(game, game.tick)),
    titles: game.achievements.titles,
    selectedTitle: game.achievements.selectedTitle,
  };
}

const STARTER = { id: 'village_guide', name: 'Village Guide' };

/** Next unreached unlock per skill (lowest level above the player's). */
function skillUnlockCtx(game: GameState): GoalContext['skillUnlocks'] {
  return SKILLS.flatMap((s) => {
    const have = getLevel(game.progression, s.id);
    const next = skillUnlocks(s.id).find((u) => u.level > have);
    return next ? [{ skill: s.id, level: next.level, have, label: next.label }] : [];
  });
}

export function goalContext(
  game: GameState,
  journal: readonly QuestJournalEntry[],
  ach: AchievementList,
): GoalContext {
  const entry = (id: string) => QUESTS.find((q) => q.id === id);
  return {
    activeQuests: journal
      .filter((j) => j.status === 'inProgress')
      .map((j) => {
        const def = entry(j.id);
        const step = def?.steps[game.quests.quests[j.id]?.step ?? 0];
        const talk = step?.condition.kind === 'talkedTo' ? step.condition.npc : undefined;
        const hint = talk ?? def?.startNpc;
        return {
          questId: j.id,
          name: j.name,
          stepText: j.stepText,
          ...(hint ? { hintTarget: hint } : {}),
        };
      }),
    availableQuests: journal
      .filter((j) => j.status === 'notStarted')
      .flatMap((j) => {
        const def = entry(j.id);
        if (!def) return [];
        const giverName = getNpcDef(def.startNpc)?.name;
        return [
          {
            questId: j.id,
            name: j.name,
            tutorial: def.tutorial === true,
            giverNpcId: def.startNpc,
            ...(giverName ? { giverName } : {}),
          },
        ];
      }),
    achievements: ach.groups
      .flatMap((g) => g.entries)
      .filter((e) => !e.done && !e.secret && e.progress > 0)
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 6)
      .map((e) => ({
        achievementId: e.id,
        name: e.name,
        current: e.progress,
        target: e.target,
      })),
    skillUnlocks: skillUnlockCtx(game),
    qpUnlocks: QP_UNLOCKS.filter((u) => u.needQp > game.quests.questPoints).map((u) => ({
      ...u,
      haveQp: game.quests.questPoints,
    })),
    starterNpc: STARTER,
  };
}

export function goalsOf(
  game: GameState,
  journal: readonly QuestJournalEntry[],
  ach: AchievementList,
): Goal[] {
  return nextGoals(goalContext(game, journal, ach), { state: game.goals });
}
