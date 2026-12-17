import { defineItems } from '@core/items';

/** Items only monsters drop. raw_chicken and raw_beef are owned by cooking. */
export const MONSTER_ITEMS = defineItems([
  { id: 'bones', name: 'Bones', examine: 'Bones of something small.', value: 1, stackable: false },
  {
    id: 'big_bones',
    name: 'Big bones',
    examine: 'Heavy bones of a large beast.',
    value: 15,
    stackable: false,
  },
  { id: 'wolf_bones', name: 'Wolf bones', examine: 'Gnawed and grey.', value: 5, stackable: false },
  { id: 'feather', name: 'Feather', examine: 'Light and soft.', value: 2, stackable: true },
  {
    id: 'cowhide',
    name: 'Cowhide',
    examine: 'Tough hide, ready for a tanner.',
    value: 20,
    stackable: false,
  },
  {
    id: 'rat_tail',
    name: 'Rat tail',
    examine: 'Long and rather unpleasant.',
    value: 1,
    stackable: false,
  },
  {
    id: 'spider_silk',
    name: 'Spider silk',
    examine: 'Sticky, strong thread.',
    value: 12,
    stackable: false,
  },
  { id: 'bat_wing', name: 'Bat wing', examine: 'Leathery and thin.', value: 8, stackable: false },
  { id: 'boar_tusk', name: 'Boar tusk', examine: 'Curved and sharp.', value: 25, stackable: false },
  { id: 'wolf_pelt', name: 'Wolf pelt', examine: 'Thick grey fur.', value: 40, stackable: false },
  {
    id: 'bandit_bandana',
    name: 'Bandit bandana',
    examine: 'A faded red cloth.',
    value: 18,
    stackable: false,
  },
  {
    id: 'bone_fragment',
    name: 'Bone fragment',
    examine: 'Brittle and old.',
    value: 3,
    stackable: true,
  },
  {
    id: 'goblin_charm',
    name: 'Goblin charm',
    examine: 'A crude lucky trinket.',
    value: 10,
    stackable: false,
  },
]);

/** Item ids dropped here but defined by other modules; the app registry must contain them. */
export const EXTERNAL_DROP_ITEM_IDS = ['raw_chicken', 'raw_beef'] as const;
