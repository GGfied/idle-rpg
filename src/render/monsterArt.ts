/**
 * Original pixel art for the ten monsters (pure, no Phaser). Every monster is DATA in MONSTER_ART keyed by
 * its `modelKey` (the monsters module's ids; render can't import features, so the key list is mirrored here
 * and a test pins it). Four body plans (quad, bird, spider, bat, humanoid) paint a posed Grid; frames are
 * idle x2, walk x4, attack x3, hit x1 and death x3 (ends lying down), each for a 'front' and 'back' view
 * (the view mirrors them for left, like the figures). Art faces right, lit from the top-left.
 */
import { gridRects, outline, ramp, CELL } from './figureArt';
import type { FigureRect, Ramp } from './figureArt';
import {
  Grid,
  NONE,
  ellipse,
  limb,
  mix,
  px,
  rotateOnto,
  squashY,
  tint,
  tone,
} from './monsterRaster';

export type MonsterAnim = 'idle' | 'walk' | 'attack' | 'hit' | 'death';
export type MonsterSide = 'front' | 'back';
export const MONSTER_ANIMS: Record<MonsterAnim, number> = {
  idle: 2,
  walk: 4,
  attack: 3,
  hit: 1,
  death: 3,
};
export const MONSTER_SIDES: readonly MonsterSide[] = ['front', 'back'];
/** Mirrored list of the monsters module's ids (render never imports features); a test pins the match. */
export const MONSTER_MODEL_KEYS = [
  'chicken',
  'rat',
  'cow',
  'goblin',
  'giant_spider',
  'hill_boar',
  'cave_bat',
  'wolf',
  'bandit',
  'skeleton',
] as const;
export type MonsterModelKey = (typeof MONSTER_MODEL_KEYS)[number];

interface Common {
  /** Tiles across (1 or 2). */
  size: 1 | 2;
  /** Death: fall on the side, or flip onto the back. */
  death: 'side' | 'flip';
}
interface QuadSpec extends Common {
  plan: 'quad';
  body: number;
  belly?: number;
  len: number;
  h: number;
  legLen: number;
  legT: number;
  head: number;
  snout: number;
  snoutCol?: number;
  ears: 'none' | 'point' | 'round' | 'floppy';
  earCol?: number;
  tail: 'thin' | 'bushy' | 'tuft' | 'short';
  horns?: number;
  tusks?: boolean;
  spots?: number;
  mane?: number;
  eye: number;
  stride: number;
}
interface BirdSpec extends Common {
  plan: 'bird';
  body: number;
  wing: number;
  comb: number;
  beak: number;
  legs: number;
}
interface SpiderSpec extends Common {
  plan: 'spider';
  body: number;
  mark: number;
  eye: number;
  leg: number;
}
interface BatSpec extends Common {
  plan: 'bat';
  body: number;
  wing: number;
  eye: number;
}
interface HumanSpec extends Common {
  plan: 'humanoid';
  /** Height scale (1 = a person). */
  s: number;
  headScale: number;
  skin: number;
  top: number;
  pants: number;
  boots: number;
  hair?: number;
  bandana?: number;
  scarf?: number;
  bone?: boolean;
  earPoints?: boolean;
  weapon: 'blade' | 'dagger' | 'rusty';
  weaponCol: number;
  wide: number;
}
export type MonsterSpec = QuadSpec | BirdSpec | SpiderSpec | BatSpec | HumanSpec;

export const MONSTER_ART: Record<MonsterModelKey, MonsterSpec> = {
  chicken: {
    plan: 'bird',
    size: 1,
    death: 'flip',
    body: 0xf2ede0,
    wing: 0xd6cdb8,
    comb: 0xd23a2e,
    beak: 0xe8a830,
    legs: 0xe0a030,
  },
  rat: {
    plan: 'quad',
    size: 1,
    death: 'flip',
    body: 0x6e5a4a,
    belly: 0x9a8570,
    len: 18,
    h: 9,
    legLen: 4,
    legT: 2,
    head: 5,
    snout: 3,
    snoutCol: 0xd8a0a0,
    ears: 'round',
    earCol: 0xd8a0a0,
    tail: 'thin',
    eye: 0xe03030,
    stride: 3,
  },
  cow: {
    plan: 'quad',
    size: 2,
    death: 'flip',
    body: 0xf0ece4,
    belly: 0xe0d4c4,
    len: 52,
    h: 26,
    legLen: 16,
    legT: 5,
    head: 10,
    snout: 6,
    snoutCol: 0xe8b0a8,
    ears: 'floppy',
    earCol: 0x3a3430,
    tail: 'tuft',
    horns: 4,
    spots: 0x2e2a28,
    eye: 0x1a1210,
    stride: 5,
  },
  goblin: {
    plan: 'humanoid',
    size: 1,
    death: 'side',
    s: 0.72,
    headScale: 1.35,
    skin: 0x6a9a3a,
    top: 0x6a4a2a,
    pants: 0x4a3a28,
    boots: 0x2a2018,
    earPoints: true,
    weapon: 'rusty',
    weaponCol: 0x9a8a78,
    wide: 1,
  },
  giant_spider: {
    plan: 'spider',
    size: 1,
    death: 'flip',
    body: 0x2c2430,
    mark: 0xb8362e,
    eye: 0xff5040,
    leg: 0x3a2e3a,
  },
  hill_boar: {
    plan: 'quad',
    size: 2,
    death: 'flip',
    body: 0x6a4a34,
    belly: 0x8a6a4c,
    len: 46,
    h: 24,
    legLen: 12,
    legT: 5,
    head: 10,
    snout: 7,
    snoutCol: 0xb08a78,
    ears: 'point',
    tail: 'short',
    tusks: true,
    mane: 0x3a281c,
    eye: 0x1a1210,
    stride: 4,
  },
  cave_bat: {
    plan: 'bat',
    size: 1,
    death: 'flip',
    body: 0x4a3c58,
    wing: 0x32283e,
    eye: 0xff4a3a,
  },
  wolf: {
    plan: 'quad',
    size: 1,
    death: 'flip',
    body: 0x7a7e86,
    belly: 0xb8bcc2,
    len: 30,
    h: 13,
    legLen: 12,
    legT: 3,
    head: 7,
    snout: 5,
    snoutCol: 0x9a9ea6,
    ears: 'point',
    tail: 'bushy',
    mane: 0x5a5e66,
    eye: 0xe8c030,
    stride: 5,
  },
  bandit: {
    plan: 'humanoid',
    size: 1,
    death: 'side',
    s: 1,
    headScale: 1,
    skin: 0xd09a72,
    top: 0x4a3a2c,
    pants: 0x2e2a30,
    boots: 0x1e1812,
    hair: 0x2a1c14,
    bandana: 0x7a2a2a,
    scarf: 0xc23a30,
    weapon: 'dagger',
    weaponCol: 0xc4c8d0,
    wide: 1,
  },
  skeleton: {
    plan: 'humanoid',
    size: 1,
    death: 'side',
    s: 1.02,
    headScale: 1,
    skin: 0xe6e0cc,
    top: 0xe6e0cc,
    pants: 0xd8d2bc,
    boots: 0xc8c2ac,
    bone: true,
    weapon: 'blade',
    weaponCol: 0x8a9096,
    wide: 0.7,
  },
};

/** Grid cells: size-1 monsters 64x64 (a figure is 36x64), size-2 monsters 112x88. */
export function gridSize(size: 1 | 2): { w: number; h: number } {
  return size === 2 ? { w: 112, h: 88 } : { w: 64, h: 64 };
}
/** Feet row for a grid height (a little room for the outline). */
const feetRow = (h: number): number => h - 4;

interface Pose {
  bob: number;
  phase: number;
  moving: boolean;
  lunge: number;
  /** Attack arm/weapon angles (humanoid) and bite open (quad/bird). */
  arm: number;
  wep: number;
  flap: number;
  atk: boolean;
}

function poseFor(anim: MonsterAnim, frame: number): Pose {
  const p: Pose = {
    bob: 0,
    phase: 0,
    moving: false,
    lunge: 0,
    arm: 0.15,
    wep: 2.4,
    flap: 0,
    atk: false,
  };
  if (anim === 'idle') {
    p.bob = frame === 1 ? 1 : 0;
    p.flap = frame === 1 ? -1 : 1;
  } else if (anim === 'walk') {
    p.phase = frame;
    p.moving = true;
    p.bob = frame % 2 === 1 ? -1 : 0;
    p.flap = [1, 0.5, -1, -0.5][frame % 4]!;
  } else if (anim === 'attack') {
    p.atk = true;
    const a = [
      { l: -2, arm: -2.5, wep: -3.0, flap: 1 },
      { l: 5, arm: 1.5, wep: 1.9, flap: -1 },
      { l: 1, arm: 0.6, wep: 1.2, flap: 0 },
    ][frame % 3]!;
    p.lunge = a.l;
    p.arm = a.arm;
    p.wep = a.wep;
    p.flap = a.flap;
  } else if (anim === 'hit') {
    p.lunge = -3;
    p.bob = 1;
    p.arm = -0.6;
    p.wep = 1.6;
  }
  return p;
}

const dir = (a: number): [number, number] => [Math.sin(a), Math.cos(a)];
const DARK = 0x12101a;

/** Walk offsets for two alternating leg groups: horizontal swing and lift. */
function gait(p: Pose, stride: number, lift: number): [number, number, number, number] {
  if (!p.moving) return [0, 0, 0, 0];
  const s = Math.sin((p.phase * Math.PI) / 2);
  const c = Math.cos((p.phase * Math.PI) / 2);
  return [s * stride, Math.max(0, -c) * lift, -s * stride, Math.max(0, c) * lift];
}

/** Cow patches: [x offset, y offset, rx, ry] as fractions of the body length / height. */
const PATCHES: [number, number, number, number][] = [
  [-0.22, -0.15, 0.13, 0.32],
  [0.05, 0.2, 0.1, 0.25],
  [0.3, -0.3, 0.08, 0.2],
  [-0.38, 0.2, 0.07, 0.22],
];

function paintQuad(g: Grid, sp: QuadSpec, p: Pose, back: boolean, fy: number): void {
  const cx = g.w / 2;
  const body = ramp(sp.body);
  const belly = ramp(sp.belly ?? sp.body);
  const dark = ramp(mix(sp.body, DARK, 0.35));
  const by = fy - sp.legLen - sp.h / 2 + p.bob;
  const bx = cx - 2 + p.lunge * 0.4;
  const [aD, aL, bD, bL] = gait(p, sp.stride, 3);
  const legs: [number, number, number, number, Ramp][] = [
    // far pair first (shadowed), then near pair
    [bx + sp.len * 0.28 + 2, aD, aL, 0, dark],
    [bx - sp.len * 0.28 + 2, bD, bL, 0, dark],
  ].map(([x, d, l, , r]) => [x, d, l, 0, r] as [number, number, number, number, Ramp]);
  const near: [number, number, number, number, Ramp][] = [
    [bx + sp.len * 0.28 - 2, bD, bL, 0, body],
    [bx - sp.len * 0.28 - 2, aD, aL, 0, body],
  ];
  const drawLeg = (hx: number, d: number, l: number, rp: Ramp): void => {
    const hy = by + sp.h * 0.25;
    limb(g, hx, hy, hx + d, fy - l, sp.legT, rp);
    ellipse(g, hx + d + 0.5, fy - l, sp.legT * 0.7, 1.4, () =>
      sp.mane ? ramp(sp.mane)[1] : dark[1],
    );
  };
  for (const [x, d, l, , r] of legs) drawLeg(x, d, l, r);
  // tail
  const tx = bx - sp.len / 2;
  const ty = by - sp.h * 0.2;
  const tailR = sp.tail === 'bushy' ? body : belly;
  if (sp.tail === 'thin')
    limb(g, tx, ty + 2, tx - 7, ty + 5 + (p.moving ? p.bob * 2 : 0), 1.4, ramp(0xd8a0a0));
  else if (sp.tail === 'bushy') limb(g, tx + 2, ty, tx - 8, ty + 6 - p.bob, 5, tailR);
  else if (sp.tail === 'tuft') {
    limb(g, tx + 2, ty, tx - 3, ty + 12, 1.8, body);
    ellipse(g, tx - 3, ty + 13, 2.2, 3, (_x, _y, l) => tone(ramp(0x3a3430), l));
  } else limb(g, tx + 2, ty, tx - 3, ty - 2, 2.4, body);
  // body (belly colour low, mane ridge on top)
  ellipse(g, bx, by, sp.len / 2, sp.h / 2, (x, y, lum) => {
    if (y > by + sp.h * 0.22) return tone(belly, lum - 0.1);
    if (sp.mane && y < by - sp.h * 0.32) return tone(ramp(sp.mane), lum);
    if (
      sp.spots &&
      PATCHES.some(
        ([ox, oy, rx, ry]) =>
          (((x - bx) / sp.len - ox) / rx) ** 2 + (((y - by) / sp.h - oy) / ry) ** 2 < 1,
      )
    )
      return tone(ramp(sp.spots), lum);
    return tone(body, lum);
  });
  for (const [x, d, l, , r] of near) drawLeg(x, d, l, r);
  // head
  const hx = bx + sp.len / 2 - 1 + p.lunge;
  const hy = by - sp.h * 0.18 + (p.atk && p.lunge > 2 ? 2 : 0);
  limb(g, bx + sp.len * 0.3, by - 1, hx - 1, hy, sp.head * 1.3, body);
  const earCol = ramp(sp.earCol ?? sp.body);
  const horn = ramp(0xe8e0c8);
  if (sp.horns) limb(g, hx - 2, hy - sp.head * 0.8, hx - 1, hy - sp.head * 0.8 - sp.horns, 2, horn);
  if (sp.ears === 'point')
    limb(g, hx - 3, hy - sp.head * 0.7, hx - 4, hy - sp.head * 0.7 - 6, 3, earCol);
  else if (sp.ears === 'round')
    ellipse(g, hx - 3, hy - sp.head * 0.8, 2.6, 2.6, (_x, _y, l) => tone(earCol, l));
  else if (sp.ears === 'floppy') limb(g, hx - 5, hy - sp.head * 0.6, hx - 8, hy + 1, 3.6, earCol);
  ellipse(g, hx, hy, sp.head, sp.head * 0.9, (_x, _y, lum) => tone(body, lum - (back ? 0.15 : 0)));
  if (back) return;
  const sn = ramp(sp.snoutCol ?? sp.body);
  const open = p.atk && p.lunge > 2 ? 2 : 0;
  ellipse(
    g,
    hx + sp.head * 0.85,
    hy + sp.head * 0.25 + open * 0.3,
    sp.snout,
    sp.snout * 0.62,
    (_x, _y, l) => tone(sn, l),
  );
  if (open)
    for (let x = 0; x < sp.snout; x++) px(g, hx + sp.head * 0.7 + x, hy + sp.head * 0.55, 0xf4f0e8);
  px(g, hx + sp.head * 0.3, hy - sp.head * 0.25, sp.eye);
  px(g, hx + sp.head * 0.3 + 1, hy - sp.head * 0.25, sp.eye);
  px(g, hx + sp.head * 0.3, hy - sp.head * 0.25 - 1, 0xf8f4e8);
  px(g, hx + sp.head * 0.85 + sp.snout - 1, hy + sp.head * 0.1, 0x2a1818);
  if (sp.tusks) {
    limb(
      g,
      hx + sp.head * 0.8,
      hy + sp.head * 0.55,
      hx + sp.head * 1.1 + 2,
      hy + sp.head * 0.15,
      2,
      horn,
    );
    limb(
      g,
      hx + sp.head * 0.5,
      hy + sp.head * 0.6,
      hx + sp.head * 0.7 + 1,
      hy + sp.head * 0.25,
      1.6,
      horn,
    );
  }
}

function paintBird(g: Grid, sp: BirdSpec, p: Pose, back: boolean, fy: number): void {
  const cx = g.w / 2;
  const body = ramp(sp.body);
  const legR = ramp(sp.legs);
  const [aD, aL, bD, bL] = gait(p, 3, 2);
  const by = fy - 11 + p.bob;
  for (const [d, l, dx] of [
    [bD, bL, 2],
    [aD, aL, -2],
  ] as const) {
    limb(g, cx + dx, by + 4, cx + dx + d, fy - l, 1.6, legR);
    for (const t of [-2, 0, 2]) px(g, cx + dx + d + t + 1, fy - l, legR[2]);
  }
  // tail feathers
  limb(g, cx - 7, by, cx - 11, by - 7, 3, ramp(sp.wing));
  limb(g, cx - 7, by + 1, cx - 12, by - 3, 2.5, body);
  ellipse(g, cx - 1, by, 9, 7, (_x, _y, lum) => tone(body, lum));
  ellipse(g, cx - 2, by + 1, 5, 3.2, (_x, _y, lum) => tone(ramp(sp.wing), lum + (p.atk ? 0.3 : 0)));
  // head: pecks forward and down on attack
  const hx = cx + 6 + p.lunge * 0.8;
  const hy = by - 8 + (p.atk && p.lunge > 2 ? 6 : 0);
  limb(g, cx + 4, by - 3, hx, hy, 4, body);
  ellipse(g, hx, hy, 4, 4, (_x, _y, l) => tone(body, l - (back ? 0.15 : 0)));
  const comb = ramp(sp.comb);
  ellipse(g, hx - 1, hy - 4.5, 2, 2, (_x, _y, l) => tone(comb, l));
  if (back) return;
  limb(g, hx + 3, hy, hx + 7, hy + 1, 2.4, ramp(sp.beak));
  ellipse(g, hx + 3, hy + 3.5, 1.4, 2, (_x, _y, l) => tone(comb, l));
  px(g, hx + 1, hy - 1, 0x1a1210);
  px(g, hx + 2, hy - 1, 0x1a1210);
}

function paintSpider(g: Grid, sp: SpiderSpec, p: Pose, back: boolean, fy: number): void {
  const cx = g.w / 2;
  const body = ramp(sp.body);
  const legR = ramp(sp.leg);
  const [aD, aL, bD, bL] = gait(p, 3, 3);
  const by = fy - 12 + p.bob;
  const raise = p.atk ? (p.lunge > 2 ? 4 : 8) : 0;
  const draw = (side: -1 | 1): void => {
    const shade = side < 0 ? -0.25 : 0;
    for (let i = 0; i < 4; i++) {
      const reach = 8 + (i === 1 || i === 2 ? 3 : 0);
      const fx = cx + side * 3 + (i - 1.5) * 7 + (side > 0 ? 4 : -4);
      const dx = (i % 2 === 0 ? aD : bD) * (side > 0 ? 1 : -1) * 0.7;
      const l = i % 2 === 0 ? aL : bL;
      const rz = i === 3 ? raise : 0; // front legs rear up
      const jx = cx + side * (6 + i) + (i - 1.5) * 4;
      limb(g, cx + (i - 1.5) * 3 + p.lunge * 0.3, by, jx, by - 8 - rz, 2, legR, shade);
      limb(
        g,
        jx,
        by - 8 - rz,
        fx + dx + (i === 3 ? p.lunge : 0),
        fy - l - (i === 3 ? rz * 1.2 : 0),
        1.6,
        legR,
        shade,
      );
      void reach;
    }
  };
  draw(-1);
  ellipse(g, cx - 6, by - 1, 9, 7.5, (x, y, lum) => {
    if (!back && Math.abs(x - (cx - 7)) < 2 && y > by - 4 && y < by + 3)
      return tone(ramp(sp.mark), lum + 0.2);
    return tone(body, lum);
  });
  ellipse(g, cx + 5 + p.lunge * 0.6, by, 5.5, 5, (_x, _y, lum) =>
    tone(body, lum - (back ? 0.15 : 0)),
  );
  draw(1);
  if (back) return;
  const ex = cx + 7 + p.lunge * 0.6;
  for (const [dx, dy] of [
    [0, -2],
    [2, -2],
    [1, 0],
    [3, 0],
  ] as const)
    px(g, ex + dx, by + dy, sp.eye);
  if (p.atk) {
    limb(g, ex + 1, by + 3, ex + 1, by + 6, 1.2, ramp(0xe8e0d0));
    limb(g, ex + 4, by + 3, ex + 4, by + 6, 1.2, ramp(0xe8e0d0));
  }
}

function paintBat(g: Grid, sp: BatSpec, p: Pose, back: boolean, fy: number): void {
  const cx = g.w / 2;
  const body = ramp(sp.body);
  const wing = ramp(sp.wing);
  const by = fy - 24 + p.bob * 2 - p.flap * 1.5;
  const tipY = by - 2 - p.flap * 12;
  const draw = (side: -1 | 1, shade: number): void => {
    const sx = cx + side * 3;
    const tip = cx + side * 21 + (side > 0 ? p.lunge : 0);
    // arm bone + three finger bones, then the membrane between them
    const fingers: [number, number][] = [
      [tip, tipY],
      [tip - side * 4, tipY + 9 + p.flap * -3],
      [cx + side * 12, by + 9 - p.flap * 3],
    ];
    for (let i = 0; i < 40; i++) {
      const t = i / 39;
      const ax = sx + (fingers[0]![0] - sx) * t;
      const ay = by + (fingers[0]![1] - by) * t;
      const bx2 = sx + (fingers[2]![0] - sx) * t;
      const by2 = by + 3 + (fingers[2]![1] - by - 3) * t;
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        g.set(
          Math.round(ax + (bx2 - ax) * u),
          Math.round(ay + (by2 - ay) * u),
          tone(wing, 0.3 - 0.6 * u + shade),
        );
      }
    }
    for (const [fx, fy2] of fingers)
      limb(g, sx, by, fx, fy2, 1.3, ramp(mix(sp.wing, 0x000000, 0.2)), shade);
  };
  draw(-1, -0.25);
  ellipse(g, cx, by + 2, 5, 6.5, (_x, _y, lum) => tone(body, lum));
  draw(1, 0);
  const hx = cx + 1 + p.lunge * 0.5;
  const hy = by - 5;
  limb(g, hx - 3, hy - 1, hx - 4, hy - 6, 2.6, body);
  limb(g, hx + 3, hy - 1, hx + 4, hy - 6, 2.6, body);
  ellipse(g, hx, hy, 4.4, 4, (_x, _y, lum) => tone(body, lum - (back ? 0.15 : 0)));
  if (back) return;
  px(g, hx - 1, hy - 1, sp.eye);
  px(g, hx + 2, hy - 1, sp.eye);
  px(g, hx, hy + 2, 0xf4f0e8);
  px(g, hx + 2, hy + 2, 0xf4f0e8);
  limb(g, cx - 2, by + 8, cx - 3, by + 11, 1.6, body);
  limb(g, cx + 2, by + 8, cx + 3, by + 11, 1.6, body);
}

function paintHuman(g: Grid, sp: HumanSpec, p: Pose, back: boolean, fy: number): void {
  const cx = g.w / 2;
  const s = sp.s;
  const skin = ramp(sp.skin, !sp.bone);
  const top = ramp(sp.top);
  const pants = ramp(sp.pants);
  const boots = ramp(sp.boots);
  const legL = 19 * s;
  const torsoH = 18 * s;
  const hipY = fy - legL + p.bob;
  const shY = hipY - torsoH;
  const headR = 6 * s * sp.headScale;
  const hx = cx + 1 + p.lunge * 0.5;
  const hy = shY - headR * 0.7;
  const swing = p.moving ? Math.sin((p.phase * Math.PI) / 2) : 0;
  const lift = p.moving ? Math.max(0, Math.cos((p.phase * Math.PI) / 2)) * 3 : 0;
  const lift2 = p.moving ? Math.max(0, -Math.cos((p.phase * Math.PI) / 2)) * 3 : 0;
  const legT = (sp.bone ? 2.4 : 4.2) * s;
  const armT = (sp.bone ? 1.9 : 3.4) * s;
  const leg = (x: number, a: number, l: number, rp: Ramp, brp: Ramp): void => {
    const fx = x + Math.sin(a) * legL;
    limb(g, x, hipY, fx, fy - 1 - l, legT, rp);
    ellipse(g, fx + 1.5, fy - 1 - l, 3.4 * s + 1, 2, (_x, _y, lm) => tone(brp, lm));
  };
  const armLen = 15 * s;
  const arm = (x: number, a: number, rp: Ramp, shade: number): [number, number] => {
    const [dx, dy] = dir(a);
    const hx2 = x + dx * armLen;
    const hy2 = shY + 3 + dy * armLen;
    limb(g, x, shY + 3, hx2, hy2, armT, rp, shade);
    ellipse(g, hx2, hy2, armT * 0.6, armT * 0.6, (_x, _y, l) => tone(skin, l + shade));
    return [hx2, hy2];
  };
  // far arm + far leg
  const sleeve = sp.bone ? skin : top;
  const farA = p.atk ? -0.3 : -0.2 - swing * 0.6;
  arm(cx + 5 * sp.wide, farA, sleeve, -0.3);
  leg(cx + 2.5 * s, -swing * 0.6, lift2, pants, boots);
  // torso
  const w = (sp.bone ? 5.5 : 9.5 * s) * sp.wide + (sp.bone ? 0 : 0.5);
  ellipse(g, cx + 1, (shY + hipY) / 2 + 1, w, torsoH / 2 + 1, (x, y, lum) => {
    if (sp.bone) {
      const rib = (y - shY) % 3 === 0 && y < hipY - 4 && Math.abs(x - cx - 1) < w - 1;
      return rib ? ramp(sp.top)[0] : tone(ramp(mix(sp.top, 0x20181a, 0.45)), lum - 0.2);
    }
    if (sp.scarf && y < shY + 3) return tone(ramp(sp.scarf), lum);
    return tone(top, lum + (y > hipY - 3 ? -0.2 : 0));
  });
  if (sp.bone) {
    for (let y = Math.round(shY); y < hipY; y++) px(g, cx + 1, y, ramp(sp.top)[2]); // spine
    ellipse(g, cx + 1, hipY - 1, 5, 2.5, (_x, _y, l) => tone(ramp(sp.pants), l));
  } else if (!back) {
    for (let x = -w; x < w; x++) px(g, cx + 1 + x, hipY - 3, ramp(0x3a2818)[1]); // belt
  }
  leg(cx - 2.5 * s, swing * 0.6, lift, pants, boots);
  // head
  if (sp.earPoints) {
    limb(g, hx - headR * 0.6, hy - 1, hx - headR * 1.7, hy - 4, 3, skin);
    limb(g, hx + headR * 0.7, hy - 1, hx + headR * 1.7, hy - 4, 3, skin, -0.2);
  }
  ellipse(g, hx, hy, headR, headR * 1.05, (_x, y, lum) => {
    if (sp.bone) return tone(ramp(sp.skin), lum);
    if (back || (sp.hair && y < hy - headR * 0.35)) return tone(ramp(sp.hair ?? sp.skin), lum);
    return tone(skin, lum);
  });
  if (sp.bandana) {
    ellipse(g, hx, hy - headR * 0.35, headR + 0.5, headR * 0.45, (_x, _y, l) =>
      tone(ramp(sp.bandana!), l),
    );
    limb(
      g,
      hx - headR,
      hy - headR * 0.35,
      hx - headR - 4,
      hy - headR * 0.35 + 3,
      2,
      ramp(sp.bandana),
    );
  }
  if (!back) {
    const eye = sp.bone ? 0x14101a : sp.earPoints ? 0xe8d020 : 0x1a1210;
    const ey = hy - headR * 0.1;
    const ew = sp.bone ? 2 : 1;
    for (let i = 0; i < ew; i++) {
      px(g, hx + headR * 0.15 + i, ey, eye);
      px(g, hx + headR * 0.15 + i, ey + 1, eye);
      px(g, hx + headR * 0.6 + i + 1, ey, eye);
      px(g, hx + headR * 0.6 + i + 1, ey + 1, eye);
    }
    px(g, hx + headR * 0.4, hy + headR * 0.5, sp.bone ? 0x14101a : mix(sp.skin, 0x7a2a28, 0.6));
    px(g, hx + headR * 0.6, hy + headR * 0.5, sp.bone ? 0x14101a : mix(sp.skin, 0x7a2a28, 0.6));
    if (sp.earPoints) px(g, hx + headR * 0.5, hy + headR * 0.55, 0xf0ead0); // crooked fang
  }
  // near arm + weapon on top
  const nearA = p.atk || p.arm !== 0.15 ? p.arm : 0.15 + swing * 0.6;
  const [wx, wy] = arm(cx - 4 * sp.wide, nearA, sleeve, 0);
  const wa = p.atk || p.arm !== 0.15 ? p.wep : nearA + 2.4;
  const wl = (sp.weapon === 'dagger' ? 9 : sp.weapon === 'rusty' ? 12 : 17) * Math.max(0.8, s);
  const [ddx, ddy] = dir(wa);
  const wr = ramp(sp.weaponCol);
  limb(g, wx, wy, wx + ddx * wl, wy + ddy * wl, sp.weapon === 'rusty' ? 2.8 : 1.8, wr);
  const [gx, gy] = dir(wa + Math.PI / 2);
  limb(g, wx - gx * 2.5, wy - gy * 2.5, wx + gx * 2.5, wy + gy * 2.5, 1.6, ramp(0x5a3a1e));
}

function paint(sp: MonsterSpec, p: Pose, back: boolean, g: Grid): void {
  const fy = feetRow(g.h);
  if (sp.plan === 'quad') paintQuad(g, sp, p, back, fy);
  else if (sp.plan === 'bird') paintBird(g, sp, p, back, fy);
  else if (sp.plan === 'spider') paintSpider(g, sp, p, back, fy);
  else if (sp.plan === 'bat') paintBat(g, sp, p, back, fy);
  else paintHuman(g, sp, p, back, fy);
}

/** Death rotation per stage (rad): tilt, fall, rest. */
const DEATH_SIDE = [0.45, 1.15, Math.PI / 2];
const DEATH_FLIP = [0.5, 1.9, Math.PI];

/** One frame as a colour grid (NONE = transparent), outlined. */
export function paintMonster(
  key: MonsterModelKey,
  anim: MonsterAnim,
  frame: number,
  view: MonsterSide,
): Grid {
  const sp = MONSTER_ART[key];
  const { w, h } = gridSize(sp.size);
  let g = new Grid(w, h);
  const fy = feetRow(h);
  paint(
    sp,
    poseFor(anim === 'death' ? 'idle' : anim, anim === 'death' ? 0 : frame),
    view === 'back',
    g,
  );
  if (anim === 'death') {
    const angles = sp.death === 'flip' ? DEATH_FLIP : DEATH_SIDE;
    const a = angles[Math.min(frame, 2)]!;
    const py = sp.death === 'flip' ? fy - (sp.size === 2 ? 20 : 12) : fy;
    g = rotateOnto(g, a, w / 2, py, fy);
    if (sp.death === 'flip') g = squashY(g, [1, 0.85, 0.55][Math.min(frame, 2)]!, fy);
    if (frame === 2) tint(g, 0x20202a, 0.12);
  }
  if (anim === 'hit') tint(g, 0xffe8e0, 0.55);
  outline(g);
  return g;
}

const rectCache = new Map<string, FigureRect[]>();
/** Frame as merged rectangles in art px, feet at (0, 0), centred on x. Cached per key/anim/frame/view. */
export function monsterRects(
  key: MonsterModelKey,
  anim: MonsterAnim,
  frame: number,
  view: MonsterSide,
): FigureRect[] {
  const f = Math.min(Math.max(0, Math.floor(frame)), MONSTER_ANIMS[anim] - 1);
  const id = `${key}|${anim}|${f}|${view}`;
  let r = rectCache.get(id);
  if (!r) {
    const g = paintMonster(key, anim, f, view);
    r = gridRects(g, (-g.w * CELL) / 2, -(feetRow(g.h) + 1) * CELL);
    rectCache.set(id, r);
  }
  return r;
}

/** Drawn extent in art px: height above the feet and half width, measured from the standing idle frame. */
const extentCache = new Map<MonsterModelKey, { up: number; radius: number }>();
export function monsterExtent(key: MonsterModelKey): { up: number; radius: number } {
  let e = extentCache.get(key);
  if (!e) {
    let top = 0;
    let half = 0;
    for (const r of monsterRects(key, 'idle', 0, 'front')) {
      top = Math.max(top, -r.y);
      half = Math.max(half, Math.abs(r.x), Math.abs(r.x + r.w));
    }
    e = { up: top, radius: half };
    extentCache.set(key, e);
  }
  return e;
}

export { NONE };
