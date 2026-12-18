import type { NpcDef, NpcOption } from './types';

/** Both bankers offer the same options; only the look and examine line differ. */
const BANKER_OPTIONS: NpcOption[] = [
  { id: 'talk_to', label: 'Talk-to', intent: { type: 'talk', dialogueId: 'banker_greeting' } },
  { id: 'bank', label: 'Bank', intent: { type: 'openPanel', panel: 'bankPanel' } },
];

export const NPC_DEFS: NpcDef[] = [
  {
    id: 'banker',
    name: 'Banker',
    examine: 'A calm clerk who guards the village strongbox and never loses a coin.',
    spriteKey: 'banker',
    size: 1,
    options: BANKER_OPTIONS,
    behaviour: { kind: 'idle' },
  },
  {
    id: 'banker_f',
    name: 'Banker',
    examine: 'A sharp-eyed clerk who keeps the ledgers balanced to the last coin.',
    spriteKey: 'banker_f',
    size: 1,
    options: BANKER_OPTIONS,
    behaviour: { kind: 'idle' },
  },
  {
    id: 'arms_trader',
    name: 'Brannoc the armsman',
    examine:
      'A broad, soot-smudged trader in a leather apron, with bronze blades racked behind him.',
    // No smith/trader sprite exists yet; reuse the banker look until graphics adds `arms_trader`.
    spriteKey: 'banker',
    size: 1,
    options: [
      {
        id: 'talk_to',
        label: 'Talk',
        intent: { type: 'talk', dialogueId: 'arms_trader_greeting' },
      },
      { id: 'trade', label: 'Trade', intent: { type: 'openShop', shopId: 'village_arms' } },
    ],
    behaviour: { kind: 'idle' },
  },
];

/** Dialogue ids this module references; `story` must provide them. */
export const REFERENCED_DIALOGUE_IDS: string[] = ['banker_greeting', 'arms_trader_greeting'];
/** Panel ids this module references; `app/ui` must provide them. */
export const REFERENCED_PANEL_IDS: string[] = ['bankPanel'];
/** Shop ids this module references; `economy` must provide them. */
export const REFERENCED_SHOP_IDS: string[] = ['village_arms'];
