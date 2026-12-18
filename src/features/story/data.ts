import type { DialogueDef } from './types';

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
          { text: 'Goodbye.', next: 'bye' },
        ],
      },
      open: {
        type: 'action',
        intent: { type: 'openPanel', panel: 'shop:village_arms' },
        next: 'bye',
      },
      bye: { type: 'end' },
    },
  },
];
