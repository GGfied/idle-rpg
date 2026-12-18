import type { Requirement } from '@core/contracts';
import { defineItems } from '@core/items';
import type { ItemDef } from '@core/items';
import { defineEquipment } from './gear';
import type { EquipmentSlot, EquippableDef } from './gearTypes';

type Skill = 'attack' | 'defence';
interface Piece {
  readonly kind: string;
  readonly name: string;
  readonly slot: EquipmentSlot;
  readonly skill: Skill;
  readonly twoHanded?: boolean;
  readonly speed?: number;
  readonly examine: string;
  /** Per tier (bronze, iron, steel). */
  readonly attack: readonly number[];
  readonly defence: readonly number[];
  readonly str: readonly number[];
  readonly value: readonly number[];
}

const TIERS = [
  { id: 'bronze', name: 'Bronze', level: 1 },
  { id: 'iron', name: 'Iron', level: 5 },
  { id: 'steel', name: 'Steel', level: 10 },
] as const;

const Z = [0, 0, 0];
const METAL: readonly Piece[] = [
  {
    kind: 'dagger',
    name: 'dagger',
    slot: 'weapon',
    skill: 'attack',
    speed: 4,
    examine: 'A short, quick blade.',
    attack: [4, 7, 10],
    defence: Z,
    str: [3, 5, 7],
    value: [10, 40, 120],
  },
  {
    kind: 'sword',
    name: 'sword',
    slot: 'weapon',
    skill: 'attack',
    speed: 4,
    examine: 'A balanced one-handed blade.',
    attack: [5, 9, 13],
    defence: Z,
    str: [4, 7, 10],
    value: [26, 100, 280],
  },
  {
    kind: 'mace',
    name: 'mace',
    slot: 'weapon',
    skill: 'attack',
    speed: 5,
    examine: 'A heavy flanged club.',
    attack: [6, 10, 15],
    defence: Z,
    str: [6, 10, 14],
    value: [30, 110, 300],
  },
  {
    kind: 'battleaxe',
    name: 'battleaxe',
    slot: 'weapon',
    skill: 'attack',
    speed: 6,
    examine: 'Slow, but it hits very hard.',
    attack: [7, 12, 17],
    defence: Z,
    str: [10, 16, 23],
    value: [50, 200, 520],
  },
  {
    kind: 'helm',
    name: 'helm',
    slot: 'head',
    skill: 'defence',
    examine: 'Protects your head.',
    attack: Z,
    defence: [3, 6, 9],
    str: Z,
    value: [20, 80, 220],
  },
  {
    kind: 'platebody',
    name: 'platebody',
    slot: 'body',
    skill: 'defence',
    examine: 'A solid metal chest plate.',
    attack: Z,
    defence: [8, 15, 22],
    str: Z,
    value: [160, 640, 1700],
  },
  {
    kind: 'platelegs',
    name: 'platelegs',
    slot: 'legs',
    skill: 'defence',
    examine: 'Metal plates for the legs.',
    attack: Z,
    defence: [6, 11, 16],
    str: Z,
    value: [100, 400, 1000],
  },
  {
    kind: 'kiteshield',
    name: 'kiteshield',
    slot: 'shield',
    skill: 'defence',
    examine: 'A tall, pointed shield.',
    attack: Z,
    defence: [5, 9, 14],
    str: Z,
    value: [90, 360, 900],
  },
];

const LEATHER: readonly Piece[] = [
  {
    kind: 'hood',
    name: 'hood',
    slot: 'head',
    skill: 'defence',
    examine: 'A simple leather hood.',
    attack: [0],
    defence: [1],
    str: [0],
    value: [5],
  },
  {
    kind: 'body',
    name: 'body',
    slot: 'body',
    skill: 'defence',
    examine: 'A tough leather tunic.',
    attack: [0],
    defence: [3],
    str: [0],
    value: [20],
  },
  {
    kind: 'chaps',
    name: 'chaps',
    slot: 'legs',
    skill: 'defence',
    examine: 'Leather leg guards.',
    attack: [0],
    defence: [2],
    str: [0],
    value: [12],
  },
  {
    kind: 'gloves',
    name: 'gloves',
    slot: 'hands',
    skill: 'defence',
    examine: 'Soft leather gloves.',
    attack: [0],
    defence: [1],
    str: [0],
    value: [8],
  },
  {
    kind: 'boots',
    name: 'boots',
    slot: 'feet',
    skill: 'defence',
    examine: 'Sturdy leather boots.',
    attack: [0],
    defence: [1],
    str: [0],
    value: [8],
  },
];

const items: ItemDef[] = [];
const equipment: EquippableDef[] = [];

function add(id: string, name: string, p: Piece, level: number, i: number): void {
  const req: Requirement[] = level > 1 ? [{ type: 'skillLevel', skill: p.skill, level }] : [];
  items.push({ id, name, examine: p.examine, value: p.value[i] as number, stackable: false });
  equipment.push({
    itemId: id,
    slot: p.slot,
    twoHanded: p.twoHanded,
    requirements: req,
    bonuses: {
      attack: p.attack[i] as number,
      defence: p.defence[i] as number,
      meleeStrength: p.str[i] as number,
    },
    attackSpeedTicks: p.speed,
  });
}

for (const t of TIERS) {
  METAL.forEach((p) =>
    add(`${t.id}_${p.kind}`, `${t.name} ${p.name}`, p, t.level, TIERS.indexOf(t)),
  );
}
for (const p of LEATHER) add(`leather_${p.kind}`, `Leather ${p.name}`, p, 1, 0);

items.push({
  id: 'wayfarers_cape',
  name: "Wayfarer's cape",
  examine: "A cape worn by those who've finished every task in Willowbrook.",
  value: 500,
  stackable: false,
  icon: 'wayfarers_cape',
});
equipment.push({
  itemId: 'wayfarers_cape',
  slot: 'cape',
  requirements: [{ type: 'questPoints', points: 18 }],
  bonuses: { attack: 2, defence: 2, meleeStrength: 1 },
});

/** Combat gear item definitions (merge into the item registry). */
export const COMBAT_GEAR_ITEMS: readonly ItemDef[] = defineItems(items);
/** Combat gear data keyed by item id. */
export const COMBAT_GEAR: ReturnType<typeof defineEquipment> = defineEquipment(equipment);
