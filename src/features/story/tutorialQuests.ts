import type { QuestDef, QuestReward, QuestStepDef } from './questTypes';

const GUIDE = { npc: 'village_guide', dialogue: 'village_guide_greeting' };
const FOREMAN = { npc: 'quarry_foreman', dialogue: 'quarry_foreman_greeting' };
const ARMS = { npc: 'arms_trader', dialogue: 'arms_trader_greeting' };

/** Last step of every tutorial: report back (opening the giver's dialogue counts). */
const report = (npc: string, to: string): QuestStepDef => ({
  id: 'report',
  journal: `Report back to ${to}.`,
  condition: { kind: 'talkedTo', npc },
});

const gather = (skill: string, count: number): QuestStepDef['condition'] => ({
  kind: 'event',
  type: 'itemGathered',
  where: { skill },
  count,
});

function tutorial(
  id: string,
  name: string,
  description: string,
  giver: { npc: string; dialogue: string },
  giverName: string,
  steps: QuestStepDef[],
  reward: Omit<QuestReward, 'questPoints'>,
): QuestDef {
  return {
    id,
    name,
    description,
    difficulty: 'novice',
    tutorial: true,
    questPoints: 1,
    requirements: [],
    startNpc: giver.npc,
    startDialogue: giver.dialogue,
    steps: [...steps, report(giver.npc, giverName)],
    reward: { ...reward, questPoints: 1 },
  };
}

/** Teach-and-reward quests for each skill. No skill is locked behind them. */
export const TUTORIAL_QUESTS: QuestDef[] = [
  tutorial(
    'tutorial_woodcutting',
    'Chop Chop',
    'Learn to fell trees and gather logs.',
    GUIDE,
    'the Village Guide',
    [
      {
        id: 'chop',
        journal: 'Chop 5 logs from the trees near the village.',
        condition: gather('woodcutting', 5),
      },
    ],
    { coins: 25, xp: { woodcutting: 80 }, items: [{ itemId: 'iron_axe', count: 1 }] },
  ),
  tutorial(
    'tutorial_fishing',
    'A Fine Catch',
    'Learn to net fish at the river.',
    GUIDE,
    'the Village Guide',
    [
      {
        id: 'catch',
        journal: 'Catch 4 fish at a fishing spot by the river.',
        condition: gather('fishing', 4),
      },
    ],
    { coins: 25, xp: { fishing: 80 }, items: [{ itemId: 'small_fishing_net', count: 1 }] },
  ),
  tutorial(
    'tutorial_cooking',
    'Hot Off the Fire',
    'Learn to cook food so it does not burn.',
    GUIDE,
    'the Village Guide',
    [
      {
        id: 'cook',
        journal: 'Cook 3 fish or chicken on a fire or range.',
        condition: { kind: 'event', type: 'itemCooked', where: { burnt: false }, count: 3 },
      },
    ],
    { coins: 25, xp: { cooking: 80 }, items: [{ itemId: 'raw_shrimp', count: 5 }] },
  ),
  tutorial(
    'tutorial_mining',
    'Rock Solid',
    'Learn to mine ore at the quarry.',
    FOREMAN,
    'the quarry foreman',
    [
      {
        id: 'mine',
        journal: 'Mine 4 ore from rocks at the quarry.',
        condition: gather('mining', 4),
      },
    ],
    { coins: 25, xp: { mining: 80 }, items: [{ itemId: 'iron_pickaxe', count: 1 }] },
  ),
  tutorial(
    'tutorial_smithing',
    'Hammer and Flame',
    'Learn to smelt bars and smith at an anvil.',
    ARMS,
    'Brannoc',
    [
      {
        id: 'smelt',
        journal: 'Smelt a bronze bar at a furnace (1 copper + 1 tin ore).',
        condition: { kind: 'event', type: 'barSmelted', count: 1 },
      },
      {
        id: 'smith',
        journal: 'Smith any item at an anvil.',
        condition: { kind: 'event', type: 'itemSmithed', count: 1 },
      },
    ],
    { coins: 30, xp: { smithing: 100 }, items: [{ itemId: 'bronze_bar', count: 2 }] },
  ),
  tutorial(
    'tutorial_combat',
    'First Blood',
    'Learn to wield a weapon and win a fight.',
    ARMS,
    'Brannoc',
    [
      {
        id: 'fight',
        journal: 'Wield the dagger, then defeat 3 chickens in the fields.',
        condition: {
          kind: 'event',
          type: 'monsterKilled',
          where: { monster: 'chicken' },
          count: 3,
        },
      },
    ],
    {
      coins: 30,
      xp: { attack: 60, strength: 40, hitpoints: 40 },
      items: [{ itemId: 'bronze_sword', count: 1 }],
    },
  ),
  tutorial(
    'tutorial_prayer',
    'A Quiet Word',
    'Learn to bury bones, use prayers and visit the shrine.',
    GUIDE,
    'the Village Guide',
    [
      {
        id: 'bury',
        journal: 'Bury a set of bones. Chickens and rats drop them.',
        condition: { kind: 'event', type: 'bonesBuried', count: 1 },
      },
      {
        id: 'pray',
        journal: 'Switch on a prayer in the Prayer tab.',
        condition: { kind: 'event', type: 'prayerActivated', count: 1 },
      },
      {
        id: 'altar',
        journal: 'Use Pray-at on the village shrine altar.',
        condition: { kind: 'event', type: 'altarPrayed', count: 1 },
      },
    ],
    { coins: 30, xp: { prayer: 80 }, items: [{ itemId: 'bones', count: 3 }] },
  ),
];
