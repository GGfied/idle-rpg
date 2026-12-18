import type { DialogueDef, DialogueNode } from './types';
import { BLADE_HANDED, QUILL_HANDED } from './questData';

export const QUEST_DIALOGUES: DialogueDef[] = [
  {
    id: 'banker_f_greeting',
    npcId: 'banker_f',
    npcName: 'Banker',
    start: 'hello',
    vars: { place: 'Willowbrook' },
    nodes: {
      hello: {
        type: 'say',
        speaker: 'npc',
        text: 'Good day! Mind the ink. Welcome to {place} Bank.',
        next: 'menu',
      },
      menu: {
        type: 'choice',
        options: [
          { text: "I'd like to access my bank.", next: 'open' },
          {
            text: 'Any odd jobs going?',
            next: 'job',
            hideWhenLocked: true,
            requirement: {
              type: 'questStatus',
              questId: 'quills_for_the_clerk',
              status: 'notStarted',
              label: 'Quills for the Clerk',
            },
          },
          {
            text: 'Here are your feathers.',
            next: 'feathers',
            requirement: {
              type: 'questStatus',
              questId: 'quills_for_the_clerk',
              status: 'inProgress',
              label: 'Quills for the Clerk',
            },
          },
          { text: 'Nothing, thanks.', next: 'bye' },
        ],
      },
      open: { type: 'action', intent: { type: 'openPanel', panel: 'bankPanel' }, next: 'bye' },
      job: {
        type: 'say',
        speaker: 'npc',
        text: 'My quills are all stubby. Ten fresh feathers would save my ledgers.',
        next: 'offer',
      },
      offer: {
        type: 'choice',
        options: [
          { text: "I'll fetch some.", next: 'accept' },
          { text: 'Not just now.', next: 'bye' },
        ],
      },
      accept: {
        type: 'action',
        intent: { type: 'startQuest', questId: 'quills_for_the_clerk' },
        next: 'accepted',
      },
      accepted: {
        type: 'say',
        speaker: 'npc',
        text: 'Wonderful! Chickens in the fields have plenty.',
        next: 'bye',
      },
      feathers: {
        type: 'choice',
        options: [
          {
            text: 'Ten feathers, fresh.',
            next: 'take',
            requirement: { type: 'item', itemId: 'feather', count: 10 },
          },
          { text: 'Not yet.', next: 'bye' },
        ],
      },
      take: {
        type: 'action',
        intent: { type: 'takeItem', itemId: 'feather', count: 10 },
        next: 'flag',
      },
      flag: { type: 'action', intent: { type: 'setFlag', flag: QUILL_HANDED }, next: 'thanks' },
      thanks: {
        type: 'say',
        speaker: 'npc',
        text: 'Crisp and clean! Here is a little something for your trouble.',
        next: 'bye',
      },
      bye: { type: 'end' },
    },
  },
];

type Nodes = Record<string, DialogueNode>;

/** Nodes merged into `banker_greeting`. Menu entries: `rats_job`. */
export const BANKER_QUEST_NODES: Nodes = {
  rats_job: {
    type: 'say',
    speaker: 'npc',
    text: 'Rats in the strongroom! Big as cats, and they nibble the ledgers.',
    next: 'rats_offer',
  },
  rats_offer: {
    type: 'choice',
    options: [
      { text: "I'll deal with them.", next: 'rats_accept' },
      { text: 'Not just now.', next: 'bye' },
    ],
  },
  rats_accept: {
    type: 'action',
    intent: { type: 'startQuest', questId: 'rats_in_the_strongroom' },
    next: 'rats_accepted',
  },
  rats_accepted: {
    type: 'say',
    speaker: 'npc',
    text: 'Five should do it. Tell me when they are gone.',
    next: 'bye',
  },
};

/** Nodes merged into `arms_trader_greeting`. Menu entries: `blade_job`, `blade_sword`. */
export const ARMS_QUEST_NODES: Nodes = {
  blade_job: {
    type: 'say',
    speaker: 'npc',
    text: 'A customer wants a bronze sword and my anvil is buried in orders.',
    next: 'blade_offer',
  },
  blade_offer: {
    type: 'choice',
    options: [
      { text: "I'll forge it for you.", next: 'blade_accept' },
      { text: 'Not just now.', next: 'bye' },
    ],
  },
  blade_accept: {
    type: 'action',
    intent: { type: 'startQuest', questId: 'a_blade_for_brannoc' },
    next: 'blade_accepted',
  },
  blade_accepted: {
    type: 'say',
    speaker: 'npc',
    text: 'Smith the sword, then bring two cooked chicken. I have not eaten since dawn.',
    next: 'bye',
  },
  blade_sword: {
    type: 'choice',
    options: [
      {
        text: 'Here is the sword.',
        next: 'blade_lunch',
        requirement: { type: 'item', itemId: 'bronze_sword', count: 1 },
      },
      { text: 'Not yet.', next: 'bye' },
    ],
  },
  blade_lunch: {
    type: 'choice',
    options: [
      {
        text: 'And here is your lunch.',
        next: 'blade_takeSword',
        requirement: { type: 'item', itemId: 'cooked_chicken', count: 2 },
      },
      { text: 'Not yet.', next: 'bye' },
    ],
  },
  blade_takeSword: {
    type: 'action',
    intent: { type: 'takeItem', itemId: 'bronze_sword', count: 1 },
    next: 'blade_takeChicken',
  },
  blade_takeChicken: {
    type: 'action',
    intent: { type: 'takeItem', itemId: 'cooked_chicken', count: 2 },
    next: 'blade_flag',
  },
  blade_flag: {
    type: 'action',
    intent: { type: 'setFlag', flag: BLADE_HANDED },
    next: 'blade_thanks',
  },
  blade_thanks: {
    type: 'say',
    speaker: 'npc',
    text: 'Fine work, and chicken too! Take these bars for your trouble.',
    next: 'bye',
  },
};
