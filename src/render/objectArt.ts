/**
 * Pixel-art rectangles of the static world objects (1x art px, origin = feet, y up is negative).
 * Pure data so tests can check the drawing against the hit bounds without Phaser.
 */
export interface ObjectRect {
  color: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Drawn extents (px) the hit bounds derive from. */
export const CHEST_HALF_W = 14;
export const CHEST_TOP = 22;
export const BOOTH_HALF_W = 15;
export const BOOTH_COUNTER_TOP = 18;
export const BOOTH_SIGN_TOP = 28;
export const FURNACE_HALF_W = 14;
export const FURNACE_TOP = 32;
export const ANVIL_HALF_W = 14;
export const ANVIL_TOP = 24;
export const ALTAR_HALF_W = 14;
export const ALTAR_TOP = 30;

export const QP_GATE_HALF_W = 15;
export const QP_GATE_TOP = 30;
export const CART_STOP_HALF_W = 15;
export const CART_STOP_TOP = 28;

const r = (color: number, x: number, y: number, w: number, h: number): ObjectRect => ({
  color,
  x,
  y,
  w,
  h,
});

/** Bank chest: warm wood, silver bands, gold lock plate. */
const BANK_CHEST: ObjectRect[] = [
  r(0x7a4a22, -12, -18, 24, 16), // body
  r(0x93602d, -12, -CHEST_TOP, 24, 6), // lid
  r(0x5a3216, -12, -17, 24, 1), // lid seam
  r(0x9aa0a8, -9, -22, 3, 20),
  r(0x9aa0a8, 6, -22, 3, 20), // metal bands
  r(0xe0b84a, -2, -19, 4, 5), // lock plate
  r(0x3a2412, -1, -17, 2, 2), // keyhole
];

/** Deposit chest: dark wood, dark iron bands with rivets, a coin slot in the lid, no lock. */
const DEPOSIT_CHEST: ObjectRect[] = [
  r(0x3b2412, -12, -18, 24, 16), // body (darker than the bank chest)
  r(0x4d311a, -12, -CHEST_TOP, 24, 6), // lid
  r(0x24150a, -12, -17, 24, 1), // lid seam
  r(0x4a5058, -11, -22, 4, 20),
  r(0x4a5058, 7, -22, 4, 20), // dark iron bands
  r(0x9aa0a8, -10, -20, 1, 1),
  r(0x9aa0a8, 9, -20, 1, 1),
  r(0x9aa0a8, -10, -5, 1, 1),
  r(0x9aa0a8, 9, -5, 1, 1), // rivets
  r(0xe0b84a, -5, -CHEST_TOP + 1, 10, 4), // gold coin plate on the lid
  r(0x120a04, -3, -CHEST_TOP + 2, 6, 1), // the coin slot
  r(0xe0b84a, -1, -12, 2, 2), // coin emblem on the front
];

const BANK_BOOTH: ObjectRect[] = [
  r(0x6e4220, -BOOTH_HALF_W, -BOOTH_COUNTER_TOP + 4, BOOTH_HALF_W * 2, 14), // front
  r(0x8a5a2b, -BOOTH_HALF_W, -BOOTH_COUNTER_TOP, BOOTH_HALF_W * 2, 5), // counter top
  r(0x4a2b12, -12, -11, 24, 1),
  r(0x4a2b12, -12, -5, 24, 1), // panel seams
  r(0x3a2412, -BOOTH_HALF_W, -BOOTH_SIGN_TOP + 4, 3, 10), // sign posts
  r(0x3a2412, BOOTH_HALF_W - 3, -BOOTH_SIGN_TOP + 4, 3, 10),
  r(0xe0b84a, -10, -BOOTH_SIGN_TOP, 20, 7), // gold sign
  r(0x8a6a1a, -10, -BOOTH_SIGN_TOP + 6, 20, 1), // sign shade
  r(0x3a2412, -1, -BOOTH_SIGN_TOP + 2, 2, 3), // sign mark
];

/** Stone furnace: grey block walls, a chimney, and an arched mouth glowing orange-yellow. */
const FURNACE: ObjectRect[] = [
  r(0x6b6f76, -13, -24, 26, 22), // body
  r(0x80858c, -13, -24, 26, 3), // lit top edge
  r(0x4b4f56, -13, -5, 26, 3), // shaded base
  r(0x55595f, -7, -FURNACE_TOP, 14, 8), // chimney
  r(0x3a3d43, -7, -FURNACE_TOP, 14, 2), // chimney soot rim
  r(0x4b4f56, -13, -17, 26, 1),
  r(0x4b4f56, -13, -10, 26, 1), // mortar rows
  r(0x4b4f56, -5, -24, 1, 7),
  r(0x4b4f56, 6, -17, 1, 7),
  r(0x4b4f56, -8, -10, 1, 5), // mortar joints
  r(0x24262b, -7, -17, 14, 13), // mouth surround
  r(0x24262b, -5, -19, 10, 2), // arch top
  r(0xc23a12, -6, -16, 12, 11), // embers
  r(0xf08a1c, -5, -15, 10, 9), // glow
  r(0xffd24a, -3, -12, 6, 6), // hot core
  r(0xfff2a8, -1, -9, 2, 3), // white-hot centre
  r(0x3a3d43, -8, -4, 16, 2), // hearth lip
];

/** Anvil: dark iron on a log stump. */
const ANVIL: ObjectRect[] = [
  r(0x6a4424, -8, -10, 16, 8), // stump
  r(0x8c6236, -8, -10, 16, 2), // stump top ring
  r(0x4a2c14, -8, -4, 16, 2), // stump base shade
  r(0xb88a58, -3, -9, 6, 1), // wood ring
  r(0x2c3036, -6, -14, 12, 4), // anvil foot
  r(0x3c4148, -3, -18, 6, 4), // waist
  r(0x4a5058, -10, -23, 20, 5), // face
  r(0x4a5058, 10, -22, 4, 3), // horn
  r(0x4a5058, 13, -21, 1, 1), // horn tip
  r(0x8a929c, -10, -24, 20, 1), // bright striking surface
  r(0x1f2227, -10, -19, 20, 1), // under-shade
];

/** Stone altar: worn grey plinth, carved panels, purple runner and two lit candles. */
const ALTAR: ObjectRect[] = [
  r(0x5a5e65, -14, -5, 28, 4), // plinth
  r(0x6f737a, -12, -19, 24, 15), // body
  r(0x4b4f56, -12, -7, 24, 2), // shaded base
  r(0x585c63, -10, -17, 6, 10), // carved panels
  r(0x585c63, 4, -17, 6, 10),
  r(0xa4a9b0, -1, -17, 2, 9), // rune cross
  r(0xa4a9b0, -3, -15, 6, 2),
  r(0x9a9fa6, -13, -22, 26, 4), // slab top
  r(0xb4b9c0, -13, -22, 26, 1), // lit top edge
  r(0x7a2fa8, -5, -22, 10, 3), // runner on top
  r(0x7a2fa8, -5, -19, 10, 8), // runner drape
  r(0xe0b84a, -5, -12, 10, 1), // gold hem
  r(0xf4efe0, -11, -27, 3, 5), // candles
  r(0xf4efe0, 8, -27, 3, 5),
  r(0xffd24a, -10, -30, 1, 3), // flames
  r(0xffd24a, 9, -30, 1, 3),
  r(0xfff2a8, -10, -29, 1, 1),
  r(0xfff2a8, 9, -29, 1, 1),
];

/** Quest-point gate: sturdy wooden double gate in a gap of a stone wall, iron lock plate and bands. */
const QP_GATE: ObjectRect[] = [
  r(0x6b6f76, -15, -26, 8, 26), // left wall
  r(0x6b6f76, 7, -26, 8, 26), // right wall
  r(0x80858c, -15, -QP_GATE_TOP + 2, 8, 2), // lit wall tops
  r(0x80858c, 7, -QP_GATE_TOP + 2, 8, 2),
  r(0x4b4f56, -15, -17, 8, 1),
  r(0x4b4f56, 7, -17, 8, 1),
  r(0x4b4f56, -15, -9, 8, 1), // mortar
  r(0x4b4f56, 7, -9, 8, 1),
  r(0x6a4424, -8, -25, 16, 25), // gate boards
  r(0x8a5a2b, -8, -25, 16, 3), // top rail
  r(0x4a2b12, -1, -22, 2, 22), // centre seam
  r(0x4a2b12, -5, -22, 1, 22),
  r(0x4a2b12, 4, -22, 1, 22), // plank lines
  r(0x4a5058, -8, -19, 16, 2), // iron band
  r(0x4a5058, -8, -8, 16, 2),
  r(0x9aa0a8, -7, -19, 1, 1),
  r(0x9aa0a8, 6, -19, 1, 1), // rivets
  r(0x2c3036, -3, -16, 6, 7), // lock plate
  r(0xb4b9c0, -3, -16, 6, 1), // plate edge
  r(0xe0b84a, -1, -14, 2, 2), // keyhole glint
  r(0x3a2412, -8, -QP_GATE_TOP, 16, 1), // lintel shade
];

/** Cart stop: a small signpost with a wooden arrow board beside a hand-cart. */
const CART_STOP: ObjectRect[] = [
  r(0x3a2412, -11, -CART_STOP_TOP, 2, CART_STOP_TOP - 2), // post
  r(0x8a5a2b, -14, -CART_STOP_TOP, 10, 6), // sign board
  r(0xe0b84a, -13, -CART_STOP_TOP + 2, 6, 1), // sign mark
  r(0x5a3216, -14, -CART_STOP_TOP + 5, 10, 1), // board shade
  r(0x7a4a22, -3, -14, 17, 8), // cart bed
  r(0x93602d, -3, -14, 17, 2), // bed rim
  r(0x5a3216, -3, -8, 17, 1), // bed seam
  r(0x3a2412, 11, -20, 3, 7), // cart handle
  r(0xc9a05a, 0, -17, 5, 3), // sacks
  r(0xb58a44, 6, -17, 4, 3),
  r(0x2c3036, 0, -6, 6, 6), // wheel
  r(0x6a6e76, 1, -5, 4, 4), // wheel hub
  r(0x2c3036, -3, -2, 17, 1), // axle shadow
];

export const OBJECT_ART = {
  bank_chest: { halfW: CHEST_HALF_W, rects: BANK_CHEST },
  deposit_chest: { halfW: CHEST_HALF_W, rects: DEPOSIT_CHEST },
  bank_booth: { halfW: BOOTH_HALF_W, rects: BANK_BOOTH },
  furnace: { halfW: FURNACE_HALF_W, rects: FURNACE },
  anvil: { halfW: ANVIL_HALF_W, rects: ANVIL },
  altar: { halfW: ALTAR_HALF_W, rects: ALTAR },
  qp_gate: { halfW: QP_GATE_HALF_W, rects: QP_GATE },
  cart_stop: { halfW: CART_STOP_HALF_W, rects: CART_STOP },
} as const;
