/**
 * Worn-gear id parsing for the 2D figure: `{tier}_{piece}` -> (slot, piece, metal colour). Pure data, no Phaser.
 * Same tables as `three/gear3d.ts` (which can import this instead of keeping its own copy).
 */
export type GearSlot = 'weapon' | 'shield' | 'head' | 'body' | 'legs' | 'hands' | 'feet';

/** Tier colours (match the item icons and the 3D rig). */
export const TIER_COLORS: Record<string, number> = {
  bronze: 0xb8743a,
  iron: 0x8a9098,
  steel: 0xa9bccc,
  mithril: 0x5b7fb8,
  adamant: 0x4f8a5c,
  rune: 0x4ac0d8,
  leather: 0x7a4e2a,
};

/** Special capes by full item id: body colour + gold trim (else capes tint by tier prefix). */
export const SPECIAL_CAPES: Record<string, { color: number; trim: number }> = {
  wayfarers_cape: { color: 0x1f9a92, trim: 0xe0b84a },
};

export type GearPiece =
  | 'dagger'
  | 'sword'
  | 'mace'
  | 'battleaxe'
  | 'helm'
  | 'fullhelm'
  | 'platebody'
  | 'platelegs'
  | 'kiteshield'
  | 'hood'
  | 'body'
  | 'chaps'
  | 'gloves'
  | 'boots';

const PIECE_SLOT: Record<GearPiece, GearSlot> = {
  dagger: 'weapon',
  sword: 'weapon',
  mace: 'weapon',
  battleaxe: 'weapon',
  helm: 'head',
  fullhelm: 'head',
  hood: 'head',
  platebody: 'body',
  body: 'body',
  platelegs: 'legs',
  chaps: 'legs',
  kiteshield: 'shield',
  gloves: 'hands',
  boots: 'feet',
};
const LEATHER_PIECES = new Set<string>(['hood', 'body', 'chaps', 'gloves', 'boots']);

export interface ParsedGear {
  tier: string;
  piece: GearPiece;
  slot: GearSlot;
  color: number;
}

/** Parse `{tier}_{piece}`; null for unknown ids (leather only makes the soft pieces, metals the hard ones). */
export function parseGear(id: string): ParsedGear | null {
  const i = id.indexOf('_');
  if (i < 0) return null;
  const tier = id.slice(0, i);
  const piece = id.slice(i + 1);
  if (!Object.hasOwn(TIER_COLORS, tier) || !Object.hasOwn(PIECE_SLOT, piece)) return null;
  const soft = LEATHER_PIECES.has(piece);
  if (soft !== (tier === 'leather')) return null;
  return {
    tier,
    piece: piece as GearPiece,
    slot: PIECE_SLOT[piece as GearPiece],
    color: TIER_COLORS[tier]!,
  };
}
