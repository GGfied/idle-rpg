/**
 * Worn equipment -> figure look (2D). `lookWithGear(base, equipment)` returns a FigureLook with the gear applied:
 * rig parts are recoloured (sleeves = body, pants = legs, boots = feet, gloves = hands) and `look.gear` carries the
 * body-layer pieces (helmet, chest plates, tassets, shield, cape, amulet). Looks are cached per base + gear combo,
 * so equal gear returns the SAME object (the view's rect cache and the animator rebuild both key on it) and
 * re-equipping never allocates or leaks.
 */
import { mix } from './figureArt';
import type { FigureGear, FigureLook } from './figureArt';
import { parseGear, SPECIAL_CAPES, TIER_COLORS } from './gearParse';
import type { GearSlot } from './gearParse';

/** Item id per worn slot (the game's `EquipmentState` fits: extra slots and nulls are fine). */
export type WornGear = Partial<
  Record<GearSlot | 'neck' | 'cape' | 'ring', string | null | undefined>
>;

const CAPE_DEFAULT = 0x9a2a2a;
const AMULET_DEFAULT = 0xe0b84a;
/** Slots that change the picture, in key order. */
const VISIBLE = ['head', 'body', 'legs', 'hands', 'feet', 'shield', 'cape', 'neck'] as const;

/** Cape colour: a tier prefix ('iron_cape') else the default red. */
function accessoryColor(id: string, fallback: number): number {
  if (Object.hasOwn(SPECIAL_CAPES, id)) return SPECIAL_CAPES[id]!.color;
  const tier = id.split('_')[0] ?? '';
  return Object.hasOwn(TIER_COLORS, tier) ? TIER_COLORS[tier]! : fallback;
}

const cache = new WeakMap<FigureLook, Map<string, FigureLook>>();

export function lookWithGear(base: FigureLook, worn: WornGear): FigureLook {
  const key = VISIBLE.map((s) => worn[s] ?? '').join('|');
  if (key === '|||||||') return base;
  let per = cache.get(base);
  if (!per) cache.set(base, (per = new Map()));
  let look = per.get(key);
  if (!look) per.set(key, (look = build(base, worn)));
  return look;
}

function build(base: FigureLook, worn: WornGear): FigureLook {
  const look: FigureLook = { ...base };
  const gear: FigureGear = {};
  const part = (slot: GearSlot) => {
    const id = worn[slot];
    const p = id ? parseGear(id) : null;
    return p && p.slot === slot ? p : null;
  };
  const head = part('head');
  if (head) gear.head = { piece: head.piece as 'helm' | 'fullhelm' | 'hood', color: head.color };
  const body = part('body');
  if (body) {
    look.top = body.color;
    look.trim = mix(body.color, 0xffffff, 0.3);
    gear.body = { plate: body.piece === 'platebody', color: body.color };
  }
  const legs = part('legs');
  if (legs) {
    look.pants = mix(legs.color, 0x000000, 0.12);
    gear.legs = { plate: legs.piece === 'platelegs', color: legs.color };
  }
  const feet = part('feet');
  if (feet) look.boots = feet.color;
  const hands = part('hands');
  if (hands) look.gloves = hands.color;
  const shield = part('shield');
  if (shield) gear.shield = shield.color;
  if (worn.cape) gear.cape = accessoryColor(worn.cape, CAPE_DEFAULT);
  if (worn.neck) gear.amulet = accessoryColor(worn.neck, AMULET_DEFAULT);
  look.gear = gear;
  return look;
}
