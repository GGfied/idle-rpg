import type { ChoiceOption, DialogueDef, DialogueIntent, DialogueNode } from './types';

type Nodes = Record<string, DialogueNode>;

interface Offer {
  /** Node-id prefix; the menu option targets `${key}_job`. */
  key: string;
  questId: string;
  questName: string;
  /** Short how-to lines the giver says before the offer. */
  lines: string[];
  accept: string;
  /** Intents run on accept after the quest starts (e.g. hand over a tool). */
  extra?: DialogueIntent[];
}

/** One generic quest offer: how-to lines, offer choice, start, thanks. Nodes land in the giver's tree. */
export function offerNodes(o: Offer): Nodes {
  const nodes: Nodes = {};
  const k = o.key;
  o.lines.forEach((text, i) => {
    nodes[i === 0 ? `${k}_job` : `${k}_line${i}`] = {
      type: 'say',
      speaker: 'npc',
      text,
      next: i === o.lines.length - 1 ? `${k}_offer` : `${k}_line${i + 1}`,
    };
  });
  nodes[`${k}_offer`] = {
    type: 'choice',
    options: [
      { text: "I'll give it a go.", next: `${k}_accept` },
      { text: 'Not just now.', next: 'bye' },
    ],
  };
  const chain: DialogueIntent[] = [{ type: 'startQuest', questId: o.questId }, ...(o.extra ?? [])];
  chain.forEach((intent, i) => {
    nodes[i === 0 ? `${k}_accept` : `${k}_extra${i}`] = {
      type: 'action',
      intent,
      next: i === chain.length - 1 ? `${k}_accepted` : `${k}_extra${i + 1}`,
    };
  });
  nodes[`${k}_accepted`] = { type: 'say', speaker: 'npc', text: o.accept, next: 'bye' };
  return nodes;
}

/** Menu option that shows only while the quest is not started. */
function offerOption(text: string, o: Offer): ChoiceOption {
  return {
    text,
    next: `${o.key}_job`,
    hideWhenLocked: true,
    requirement: {
      type: 'questStatus',
      questId: o.questId,
      status: 'notStarted',
      label: o.questName,
    },
  };
}

const say = (text: string, next: string): DialogueNode => ({
  type: 'say',
  speaker: 'npc',
  text,
  next,
});

const mergeOffers = (offers: Offer[]): Nodes => Object.assign({}, ...offers.map(offerNodes));

export const GUIDE_OFFERS: Offer[] = [
  {
    key: 'wood',
    questId: 'tutorial_woodcutting',
    questName: 'Chop Chop',
    lines: [
      'Trees grow just outside the village. Tap one to chop it.',
      'Logs land in your pack. A full pack stops you, so bank often.',
    ],
    accept: 'Chop 5 logs, then come tell me. An iron axe awaits.',
  },
  {
    key: 'fish',
    questId: 'tutorial_fishing',
    questName: 'A Fine Catch',
    lines: [
      'Fishing spots ripple by the river. Tap one with a net in hand.',
      'Shrimp come first. Better fish need a higher level.',
    ],
    accept: 'Catch 4 fish and come back. A spare net is yours.',
  },
  {
    key: 'cook',
    questId: 'tutorial_cooking',
    questName: 'Hot Off the Fire',
    lines: [
      'Raw fish is no good. Tap a fire or range with food in your pack.',
      'Low levels burn food often. Keep at it.',
    ],
    accept: 'Cook 3 and come back. Shrimp for practice are yours.',
  },
  {
    key: 'pray',
    questId: 'tutorial_prayer',
    questName: 'A Quiet Word',
    lines: [
      'Bury bones from your pack for Prayer xp.',
      'Open the Prayer tab to switch prayers on. They drain points.',
      'Pray at the shrine altar to refill your points.',
    ],
    accept: 'Bury, pray, and visit the shrine. Then find me.',
  },
];

export const FOREMAN_OFFER: Offer = {
  key: 'mine',
  questId: 'tutorial_mining',
  questName: 'Rock Solid',
  lines: [
    'Rocks sit in the quarry. Tap one with a pickaxe in your pack.',
    'Copper and tin make bronze. Rocks refill after a while.',
  ],
  accept: 'Mine 4 ore and come back. Mind your head.',
};

export const ARMS_TRAIN_OFFERS: Offer[] = [
  {
    key: 'smith',
    questId: 'tutorial_smithing',
    questName: 'Hammer and Flame',
    lines: [
      'Smelt copper and tin at a furnace to make a bar.',
      'Then use the anvil with a bar and hammer to shape it.',
    ],
    accept: 'Smelt a bar, smith something, then see me.',
  },
  {
    key: 'fight',
    questId: 'tutorial_combat',
    questName: 'First Blood',
    lines: ['Open your pack and wield a weapon. Then tap a chicken.', 'Eat food to heal when low.'],
    accept: 'Here, a spare dagger. Win 3 fights and return.',
    extra: [{ type: 'giveItem', itemId: 'bronze_dagger', count: 1 }],
  },
];

/** Nodes merged into `arms_trader_greeting`. Menu entry: `train_menu`. */
export const ARMS_TRAIN_NODES: Nodes = {
  train_menu: {
    type: 'choice',
    options: [
      offerOption('Teach me smithing.', ARMS_TRAIN_OFFERS[0] as Offer),
      offerOption('Teach me to fight.', ARMS_TRAIN_OFFERS[1] as Offer),
      { text: 'Back.', next: 'menu' },
    ],
  },
  ...mergeOffers(ARMS_TRAIN_OFFERS),
};

interface StoryStep {
  offer: Offer;
  prev: { id: string; name: string };
}

const STORY: StoryStep[] = [
  {
    prev: { id: 'tutorial_combat', name: 'First Blood' },
    offer: {
      key: 'tracks',
      questId: 'tracks_in_the_woods',
      questName: 'Tracks in the Woods',
      lines: [
        'Big paw prints ring the village each dawn.',
        'Wolves, I think. Thin them out in the hills.',
      ],
      accept: 'Keep a pelt as proof, then find me.',
    },
  },
  {
    prev: { id: 'tracks_in_the_woods', name: 'Tracks in the Woods' },
    offer: {
      key: 'raid',
      questId: 'raiders_at_the_farm',
      questName: 'Raiders at the Farm',
      lines: [
        'Now goblins steal our turnips! Their camp is west.',
        'Pack cooked food. It will keep you fighting.',
      ],
      accept: 'Drive them back and find a charm.',
    },
  },
  {
    prev: { id: 'raiders_at_the_farm', name: 'Raiders at the Farm' },
    offer: {
      key: 'chief',
      questId: 'the_camp_leader',
      questName: 'The Camp Leader',
      lines: [
        'Someone leads those goblins. Spiders lurk below too.',
        'A prayer or two will keep you standing.',
      ],
      accept: 'End the raids. The village is counting on you.',
    },
  },
];

const storyNodes = (): Nodes => {
  const out: Nodes = mergeOffers(STORY.map((s) => s.offer));
  for (const s of STORY) {
    // Gate: reached only when the previous quest is done; the offer shows only if not yet started.
    out[`${s.offer.key}_gate`] = {
      type: 'choice',
      options: [offerOption('Tell me more.', s.offer), { text: 'Back.', next: 'story_menu' }],
    };
  }
  return out;
};

export const VILLAGE_GUIDE_DIALOGUE: DialogueDef = {
  id: 'village_guide_greeting',
  npcId: 'village_guide',
  npcName: 'Village Guide',
  start: 'hello',
  vars: { place: 'Willowbrook' },
  nodes: {
    hello: say('Welcome to {place}! Ask me how things work.', 'menu'),
    menu: {
      type: 'choice',
      options: [
        { text: 'Teach me a skill.', next: 'skills_menu' },
        { text: 'Any trouble in the village?', next: 'story_menu' },
        { text: 'Where is everything?', next: 'about' },
        { text: 'About quest points...', next: 'qp_info' },
        {
          text: "May I have the Wayfarer's cape?",
          next: 'cape_give',
          requirement: { type: 'questPoints', points: 18 },
        },
        { text: 'Goodbye.', next: 'bye' },
      ],
    },
    qp_info: say('Quest points unlock things. 6: a second bank tab.', 'qp_info2'),
    qp_info2: say(
      '8: Guild Supplies. 10: the Old Grove gate, south-west off the shore road.',
      'qp_info3',
    ),
    qp_info3: say(
      '12: carts between Willowbrook, the quarry and the Old Grove, 20 coins.',
      'qp_info4',
    ),
    qp_info4: say("18: the Wayfarer's cape. Ask me once you have them.", 'menu'),
    // Story cannot see inventory or worn gear, so the cape can be claimed again freely (covers a lost one).
    cape_give: {
      type: 'action',
      intent: { type: 'giveItem', itemId: 'wayfarers_cape' },
      next: 'cape_flag',
    },
    cape_flag: {
      type: 'action',
      intent: { type: 'setFlag', flag: 'wayfarers_cape_given' },
      next: 'cape_done',
    },
    cape_done: say('Wear it well, traveller. Lose it and I will find you another.', 'menu'),
    about: say('Bank by the square, forge east, shrine on the hill.', 'about2'),
    about2: say('Quarry is north, river south. Tap anywhere to walk.', 'menu'),
    skills_menu: {
      type: 'choice',
      options: [
        ...GUIDE_OFFERS.map((o) => offerOption(`Teach me: ${o.questName}.`, o)),
        { text: 'Back.', next: 'menu' },
      ],
    },
    story_menu: {
      type: 'choice',
      options: [
        ...STORY.map((s): ChoiceOption => ({
          text: `${s.offer.questName}.`,
          next: `${s.offer.key}_gate`,
          requirement: {
            type: 'questStatus',
            questId: s.prev.id,
            status: 'complete',
            label: s.prev.name,
          },
        })),
        { text: 'Back.', next: 'menu' },
      ],
    },
    ...mergeOffers(GUIDE_OFFERS),
    ...storyNodes(),
    bye: { type: 'end' },
  },
};

export const QUARRY_FOREMAN_DIALOGUE: DialogueDef = {
  id: 'quarry_foreman_greeting',
  npcId: 'quarry_foreman',
  npcName: 'Quarry Foreman',
  start: 'hello',
  nodes: {
    hello: say('Dust, dust and more dust. Looking for work?', 'menu'),
    menu: {
      type: 'choice',
      options: [
        offerOption('Teach me to mine.', FOREMAN_OFFER),
        { text: 'Just passing through.', next: 'bye' },
      ],
    },
    ...offerNodes(FOREMAN_OFFER),
    bye: { type: 'end' },
  },
};

export const TUTORIAL_DIALOGUES: DialogueDef[] = [VILLAGE_GUIDE_DIALOGUE, QUARRY_FOREMAN_DIALOGUE];
