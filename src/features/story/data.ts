import type { DialogueDef } from './types';
import { ARMS_TRAIN_NODES, TUTORIAL_DIALOGUES } from './tutorialDialogues';
import { ARMS_QUEST_NODES, BANKER_QUEST_NODES, QUEST_DIALOGUES } from './questDialogues';

export const DIALOGUES: DialogueDef[] = [
  {
    id: 'banker_greeting',
    npcId: 'banker',
    npcName: 'Banker',
    start: 'hello',
    vars: { place: 'Willowbrook' },
    nodes: {
      hello: {
        type: 'say',
        speaker: 'npc',
        text: 'Good day! Welcome to {place} Bank. How can I help?',
        next: 'menu',
      },
      menu: {
        type: 'choice',
        options: [
          { text: "I'd like to access my bank.", next: 'open' },
          { text: 'What is this place?', next: 'about' },
          {
            text: 'Any odd jobs going?',
            next: 'rats_job',
            hideWhenLocked: true,
            requirement: {
              type: 'questStatus',
              questId: 'rats_in_the_strongroom',
              status: 'notStarted',
              label: 'Rats in the Strongroom',
            },
          },
          { text: 'Nothing, thanks.', next: 'bye' },
        ],
      },
      open: { type: 'action', intent: { type: 'openPanel', panel: 'bankPanel' }, next: 'bye' },
      about: {
        type: 'say',
        speaker: 'npc',
        text: 'We keep your things safe, so your pack stays light.',
        next: 'menu',
      },
      ...BANKER_QUEST_NODES,
      bye: { type: 'end' },
    },
  },
  {
    id: 'arms_trader_greeting',
    npcId: 'arms_trader',
    npcName: 'Brannoc',
    start: 'hello',
    nodes: {
      hello: {
        type: 'say',
        speaker: 'npc',
        text: 'Mind the soot! Bronze and iron blades, armour and leather, all fairly priced.',
        next: 'steel',
      },
      steel: {
        type: 'say',
        speaker: 'npc',
        text: 'No steel here. Take that off a skeleton, or forge it yourself. I buy old gear too.',
        next: 'menu',
      },
      menu: {
        type: 'choice',
        options: [
          { text: "Let's trade.", next: 'open' },
          {
            text: 'Need a hand with any work?',
            next: 'blade_job',
            hideWhenLocked: true,
            requirement: {
              type: 'questStatus',
              questId: 'a_blade_for_brannoc',
              status: 'notStarted',
              label: 'A Blade for Brannoc',
            },
          },
          {
            text: 'I have your order.',
            next: 'blade_sword',
            requirement: {
              type: 'questStatus',
              questId: 'a_blade_for_brannoc',
              status: 'inProgress',
              label: 'A Blade for Brannoc',
            },
          },
          { text: 'Can you train me?', next: 'train_menu' },
          { text: 'Goodbye.', next: 'bye' },
        ],
      },
      open: {
        type: 'action',
        intent: { type: 'openPanel', panel: 'shop:village_arms' },
        next: 'bye',
      },
      ...ARMS_QUEST_NODES,
      ...ARMS_TRAIN_NODES,
      bye: { type: 'end' },
    },
  },
  {
    id: 'guild_clerk_greeting',
    npcId: 'guild_clerk',
    npcName: 'Guild Clerk',
    start: 'hello',
    nodes: {
      hello: {
        type: 'say',
        speaker: 'npc',
        text: 'Welcome. The guild serves proven adventurers. Quest points count here.',
        next: 'menu',
      },
      menu: {
        type: 'choice',
        options: [
          { text: 'What do you sell?', next: 'info' },
          { text: 'Goodbye.', next: 'bye' },
        ],
      },
      info: {
        type: 'say',
        speaker: 'npc',
        text: 'Guild Supplies open at 8 Quest Points. Finish quests, then come back.',
        next: 'menu',
      },
      bye: { type: 'end' },
    },
  },
  ...QUEST_DIALOGUES,
  ...TUTORIAL_DIALOGUES,
];
