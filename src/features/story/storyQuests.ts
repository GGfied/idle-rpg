import type { QuestDef } from './questTypes';

const GUIDE = 'village_guide';
const kills = (monster: string, count: number) =>
  ({ kind: 'event', type: 'monsterKilled', where: { monster }, count }) as const;

/** The village storyline. Each quest unlocks after the one before it. */
export const STORY_QUESTS: QuestDef[] = [
  {
    id: 'tracks_in_the_woods',
    name: 'Tracks in the Woods',
    description: 'Strange tracks circle the village. Something is prowling the hills.',
    difficulty: 'novice',
    questPoints: 2,
    requirements: [
      { type: 'questStatus', questId: 'tutorial_combat', status: 'complete', label: 'First Blood' },
    ],
    startNpc: GUIDE,
    startDialogue: 'village_guide_greeting',
    steps: [
      { id: 'hunt', journal: 'Defeat 3 wolves in the wolf hills.', condition: kills('wolf', 3) },
      {
        id: 'pelt',
        journal: 'Keep a wolf pelt as proof.',
        condition: { kind: 'hasItem', item: 'wolf_pelt', qty: 1 },
      },
      {
        id: 'report',
        journal: 'Show the Village Guide.',
        condition: { kind: 'talkedTo', npc: GUIDE },
      },
    ],
    reward: {
      coins: 80,
      xp: { attack: 150, strength: 150, hitpoints: 100 },
      questPoints: 2,
      flags: ['story_wolves_driven_off'],
    },
  },
  {
    id: 'raiders_at_the_farm',
    name: 'Raiders at the Farm',
    description: 'Goblins are stealing from the farms. Push them back to their camp.',
    difficulty: 'intermediate',
    questPoints: 2,
    requirements: [
      {
        type: 'questStatus',
        questId: 'tracks_in_the_woods',
        status: 'complete',
        label: 'Tracks in the Woods',
      },
      {
        type: 'questStatus',
        questId: 'tutorial_cooking',
        status: 'complete',
        label: 'Hot Off the Fire',
      },
    ],
    startNpc: GUIDE,
    startDialogue: 'village_guide_greeting',
    steps: [
      {
        id: 'raid',
        journal: 'Defeat 5 goblins at the goblin camp.',
        condition: kills('goblin', 5),
      },
      {
        id: 'charm',
        journal: 'Find a goblin charm. Goblins sometimes drop one.',
        condition: { kind: 'hasItem', item: 'goblin_charm', qty: 1 },
      },
      {
        id: 'report',
        journal: 'Show the charm to the Village Guide.',
        condition: { kind: 'talkedTo', npc: GUIDE },
      },
    ],
    reward: {
      coins: 150,
      xp: { attack: 250, defence: 200, hitpoints: 150 },
      items: [{ itemId: 'iron_bar', count: 2 }],
      questPoints: 2,
      flags: ['story_goblins_routed'],
      unlocks: ['unlock:shop_veteran_stock'],
    },
  },
  {
    id: 'the_camp_leader',
    name: 'The Camp Leader',
    description: 'Something drives the goblins on. End the raids at the source.',
    difficulty: 'experienced',
    questPoints: 3,
    requirements: [
      {
        type: 'questStatus',
        questId: 'raiders_at_the_farm',
        status: 'complete',
        label: 'Raiders at the Farm',
      },
      {
        type: 'questStatus',
        questId: 'tutorial_prayer',
        status: 'complete',
        label: 'A Quiet Word',
      },
    ],
    startNpc: GUIDE,
    startDialogue: 'village_guide_greeting',
    steps: [
      { id: 'camp', journal: 'Defeat 8 goblins in their camp.', condition: kills('goblin', 8) },
      {
        id: 'cellar',
        journal: 'Clear 2 giant spiders from the cellar.',
        condition: kills('giant_spider', 2),
      },
      {
        id: 'report',
        journal: 'Bring word to the Village Guide.',
        condition: { kind: 'talkedTo', npc: GUIDE },
      },
    ],
    reward: {
      coins: 450,
      xp: { attack: 400, strength: 400, defence: 300, hitpoints: 300 },
      items: [
        { itemId: 'steel_kiteshield', count: 1 },
        { itemId: 'steel_bar', count: 2 },
      ],
      questPoints: 3,
      flags: ['story_camp_leader_beaten'],
    },
  },
];
