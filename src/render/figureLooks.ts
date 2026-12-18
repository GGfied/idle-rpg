import type { FigureLook } from './figureArt';

/** NPC figure art keys (the `spriteKey` on NpcDefs). */
export type NpcSpriteKey =
  | 'banker'
  | 'banker_f'
  | 'villager'
  | 'villager_f'
  | 'arms_trader'
  | 'village_guide'
  | 'quarry_foreman'
  | 'guild_clerk';

/** Selectable player looks (Settings). Same rigged outfit, different hair and skin: data only. */
export type PlayerLookId = 'player' | 'player_f';

const PLAYER_BASE: FigureLook = {
  skin: 0xe8b88a,
  hair: 0x5a3b1f,
  hairStyle: 'short',
  outfit: 'tunic',
  top: 0x3a4a8c,
  trim: 0x6a78b8,
  pants: 0x2b2b3a,
  boots: 0x23232f,
  belt: 0x4a3120,
  metal: 0xc9a24a,
  // The animation rig draws both arm segments and both legs, so the body has none of them.
  rigArms: true,
  rigUpperArms: true,
  rigLegs: true,
};

/** Player looks by id. The outfit (top/trim/pants/boots) must stay equal: the rig sleeve/boots match it. */
export const PLAYER_LOOKS: Record<PlayerLookId, FigureLook> = {
  player: PLAYER_BASE,
  player_f: { ...PLAYER_BASE, skin: 0xf0c4a2, hair: 0x7a3a22, hairStyle: 'long' },
};

/** The default (male) player look. */
export const PLAYER_LOOK: FigureLook = PLAYER_LOOKS.player;

/** Narrow a saved/unknown string to a player look id (default 'player'). */
export function asPlayerLookId(id: unknown): PlayerLookId {
  return typeof id === 'string' && Object.hasOwn(PLAYER_LOOKS, id)
    ? (id as PlayerLookId)
    : 'player';
}

/** One look per NPC `spriteKey`: outfit, hair and skin are data, never branches. */
export const NPC_LOOKS: Record<NpcSpriteKey, FigureLook> = {
  banker: {
    skin: 0xe0b08a,
    hair: 0xa8a8b0,
    hairStyle: 'short',
    outfit: 'coat',
    top: 0x1c2230,
    trim: 0x2c3548,
    pants: 0x14171f,
    boots: 0x0f1014,
    metal: 0xe0b84a,
    shirt: 0xeeeae0,
  },
  banker_f: {
    skin: 0xf0c4a2,
    hair: 0x2a1820,
    hairStyle: 'long',
    outfit: 'coat',
    top: 0x1c2230,
    trim: 0x2c3548,
    pants: 0x14171f,
    boots: 0x0f1014,
    metal: 0xe0b84a,
    shirt: 0xf6f2ea,
  },
  villager: {
    skin: 0xd9a073,
    hair: 0x7a4a24,
    hairStyle: 'short',
    outfit: 'tunic',
    top: 0x8a6a3a,
    trim: 0xb89a5a,
    pants: 0x4a3a2a,
    boots: 0x2e2218,
    belt: 0x3a2818,
  },
  // Brannoc: leather apron over a soot-dark tunic, short dark hair and beard (matches the 3D look).
  arms_trader: {
    skin: 0xd09a72,
    hair: 0x2a2018,
    hairStyle: 'short',
    outfit: 'tunic',
    top: 0x2e2a28,
    trim: 0x4a423c,
    pants: 0x3a3430,
    boots: 0x2a2420,
    belt: 0x5a3a1e,
    apron: 0x7a4e2a,
    beard: 0x2a2018,
  },
  villager_f: {
    skin: 0xf0c4a0,
    hair: 0xc8923a,
    hairStyle: 'long',
    outfit: 'tunic',
    top: 0x9a3a46,
    trim: 0xd8b0a0,
    pants: 0x5a3a3a,
    boots: 0x3a2418,
    belt: 0x5a3a24,
    metal: 0xc9a24a,
  },
  // Friendly guide: green tunic, brown satchel strap (belt), grey-flecked hair, warm tan skin.
  village_guide: {
    skin: 0xd8a47a,
    hair: 0x8a7a68,
    hairStyle: 'short',
    outfit: 'tunic',
    top: 0x4a7a3a,
    trim: 0x7aa860,
    pants: 0x5a4630,
    boots: 0x3a2a1c,
    belt: 0x6a4424,
    metal: 0xc9a24a,
  },
  // Quarry foreman: dusty ochre work shirt, yellow hard cap (a helm piece), heavy boots, stubble.
  quarry_foreman: {
    skin: 0xc8946c,
    hair: 0x4a3a2c,
    hairStyle: 'short',
    outfit: 'tunic',
    top: 0x9a8a6a,
    trim: 0xb8a888,
    pants: 0x5a5448,
    boots: 0x2e2822,
    belt: 0x3a2818,
    beard: 0x4a3a2c,
    gear: { head: { piece: 'helm', color: 0xf2c21a } },
  },
  // Guild clerk: neat navy long coat with brass buttons and a cravat.
  guild_clerk: {
    skin: 0xe6bc96,
    hair: 0x3a2a22,
    hairStyle: 'short',
    outfit: 'coat',
    top: 0x1f2f5a,
    trim: 0x34487a,
    pants: 0x161a28,
    boots: 0x14141a,
    metal: 0xd8aa3a,
    shirt: 0xf2eee4,
  },
};
