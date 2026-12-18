import type { QuestDef } from './questTypes';
import { STORY_QUESTS } from './storyQuests';
import { TUTORIAL_QUESTS } from './tutorialQuests';

/** Flags set by hand-in dialogues; quest steps wait on them. */
export const QUILL_HANDED = 'quills_handed_in';
export const BLADE_HANDED = 'blade_handed_in';

export const QUESTS: QuestDef[] = [
  {
    id: 'quills_for_the_clerk',
    name: 'Quills for the Clerk',
    description: 'The bank clerk has run out of decent quills. Fetch her some fresh feathers.',
    difficulty: 'novice',
    questPoints: 1,
    requirements: [],
    startNpc: 'banker_f',
    startDialogue: 'banker_f_greeting',
    steps: [
      {
        id: 'gather',
        journal: 'Collect 10 feathers. Chickens in the fields drop them.',
        condition: { kind: 'hasItem', item: 'feather', qty: 10 },
      },
      {
        id: 'deliver',
        journal: 'Bring the 10 feathers to the bank clerk.',
        condition: { kind: 'flag', flag: QUILL_HANDED },
      },
    ],
    reward: { coins: 30, xp: { crafting: 60 }, questPoints: 1 },
  },
  {
    id: 'rats_in_the_strongroom',
    name: 'Rats in the Strongroom',
    description: 'Giant rats are gnawing the ledgers. The banker wants them gone.',
    difficulty: 'novice',
    questPoints: 1,
    requirements: [],
    startNpc: 'banker',
    startDialogue: 'banker_greeting',
    steps: [
      {
        id: 'cull',
        journal: 'Defeat 5 giant rats outside the village.',
        condition: { kind: 'event', type: 'monsterKilled', where: { monster: 'rat' }, count: 5 },
      },
      {
        id: 'report',
        journal: 'Tell the banker the rats are gone.',
        condition: { kind: 'talkedTo', npc: 'banker' },
      },
    ],
    reward: {
      coins: 40,
      xp: { attack: 60, hitpoints: 40 },
      items: [{ itemId: 'bronze_dagger', count: 1 }],
      questPoints: 1,
    },
  },
  {
    id: 'a_blade_for_brannoc',
    name: 'A Blade for Brannoc',
    description: 'Brannoc is too busy to forge a sword for a customer. Do it and bring lunch.',
    difficulty: 'intermediate',
    questPoints: 2,
    requirements: [{ type: 'skillLevel', skill: 'smithing', level: 5 }],
    startNpc: 'arms_trader',
    startDialogue: 'arms_trader_greeting',
    steps: [
      {
        id: 'forge',
        journal: 'Smith a bronze sword at an anvil.',
        condition: { kind: 'hasItem', item: 'bronze_sword', qty: 1 },
      },
      {
        id: 'lunch',
        journal: 'Cook 2 chicken for Brannoc. Cook raw chicken on a fire.',
        condition: { kind: 'hasItem', item: 'cooked_chicken', qty: 2 },
      },
      {
        id: 'deliver',
        journal: 'Bring the sword and the cooked chicken to Brannoc.',
        condition: { kind: 'flag', flag: BLADE_HANDED },
      },
    ],
    reward: {
      coins: 150,
      xp: { smithing: 150, cooking: 50 },
      items: [{ itemId: 'iron_bar', count: 2 }],
      questPoints: 2,
    },
  },
  ...TUTORIAL_QUESTS,
  ...STORY_QUESTS,
];

/** Ids other modules own; checked against their data by an app-level test. */
export const QUEST_REFERENCED_NPC_IDS: string[] = [
  'banker',
  'banker_f',
  'arms_trader',
  'village_guide',
  'quarry_foreman',
];
export const QUEST_REFERENCED_MONSTER_IDS: string[] = [
  'rat',
  'chicken',
  'wolf',
  'goblin',
  'giant_spider',
];
