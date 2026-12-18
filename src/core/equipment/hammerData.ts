import { defineItems } from '@core/items';
import { defineTools } from './logic';

/** The smithing hammer item. */
export const HAMMER_ITEMS = defineItems([
  {
    id: 'hammer',
    name: 'Hammer',
    examine: 'Good for hitting things.',
    value: 1,
    stackable: false,
    icon: 'hammer',
  },
]);

/** Smithing tools. Baseline speed, no level requirement; kind 'hammer'. */
export const SMITHING_TOOLS = defineTools({
  hammer: { kind: 'hammer', skill: 'smithing', levelRequired: 1, ticksSaved: 0 },
});
