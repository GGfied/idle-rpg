/**
 * Worn gear painted onto the figure grid (2D). Pure: draws cells into a `Grid` from `FigureGear` (data on the look).
 * Armour that the animation rig draws (sleeves, legs, boots, hands) is recoloured by `gearLook.ts` instead; this file
 * adds the pieces that live on the body: cape, helmet, chest plates, tassets, shield, amulet.
 * Same ramps and top-left light as `figureArt.ts`.
 */
import { NONE, ellipse, mix, ramp, tone } from './figureArt';
import type { FigureGear, FigureView, Grid } from './figureArt';

const DARK = 0x0e1226;
const set = (g: Grid, x: number, y: number, c: number, onlyOver = false): void => {
  if (!onlyOver || g.get(x, y) !== NONE) g.set(x, y, c);
};

/** Cape: hangs from the shoulders; in front view only its edges and the part below the hem show. */
export function paintCape(g: Grid, colour: number, view: FigureView): void {
  const c = ramp(colour);
  for (let y = 18; y <= 54; y++) {
    const flare = y > 36 ? Math.floor((y - 36) / 6) : 0;
    const l = 10 - flare;
    const r = 26 + flare;
    for (let x = l; x <= r; x++) {
      const fold = (x + (y >> 3)) % 5 === 0 ? -0.35 : 0;
      set(g, x, y, y >= 53 ? c[0] : tone(c, 0.75 - ((x - l) / (r - l + 1)) * 1.4 + fold));
    }
  }
  if (view === 'back') for (let x = 12; x <= 24; x++) g.set(x, 18, c[3]); // clasp line
}

/** Helmet over the head (head ellipse centre 18,8; 'helm' = open med helm, 'fullhelm' hides the face, 'hood'). */
export function paintHead(g: Grid, h: NonNullable<FigureGear['head']>, view: FigureView): void {
  const c = ramp(h.color);
  const back = view === 'back';
  if (h.piece === 'hood') {
    ellipse(g, 18, 8, 6.6, 7.2, (x, y, lum) => {
      const face = !back && x >= 15 && x <= 23 && y >= 6 && y <= 12;
      return face ? NONE : tone(c, lum);
    });
    for (let y = 14; y <= 17; y++)
      for (let x = 13; x <= 23; x++)
        if (back || x <= 14 || x >= 22) set(g, x, y, tone(c, 0.2 - (x - 13) * 0.1), true); // cowl
    if (!back) for (let y = 6; y <= 12; y++) g.set(14, y, c[0]); // inner shadow
    return;
  }
  const reach = h.piece === 'helm' ? 7 : 14;
  ellipse(g, 18, 8, 6.2, 7, (_x, y, lum) => (y <= reach ? tone(c, lum) : NONE));
  if (h.piece === 'helm') for (let x = 12; x <= 24; x++) set(g, x, 7, c[1], true); // brim
  if (h.piece === 'helm') {
    for (let y = 0; y <= 6; y++) set(g, 17, y, c[3], true); // crest line
    if (!back) for (let y = 8; y <= 10; y++) set(g, 19, y, c[1], true); // nose guard
  } else if (!back) {
    for (let x = 15; x <= 23; x++) g.set(x, 8, mix(DARK, c[0], 0.2)); // eye slit
    for (let x = 17; x <= 22; x += 2) g.set(x, 11, c[0]); // breath holes
    for (let y = 1; y <= 7; y++) set(g, 18, y, c[3], true);
    for (let x = 14; x <= 22; x++) set(g, x, 6, c[3], true); // brow ridge
    for (let y = 9; y <= 12; y++) {
      set(g, 13, y, c[2], true); // cheek guards
      set(g, 23, y, c[1], true);
    }
    for (let x = 13; x <= 23; x++) set(g, x, 14, c[1], true); // neck flare
  }
}

/** Chest plates / stitching over the torso cells. `plate` = metal platebody, else leather body. */
export function paintBody(g: Grid, b: NonNullable<FigureGear['body']>, view: FigureView): void {
  const c = ramp(b.color);
  const hi = view === 'front';
  for (const y of b.plate ? [24, 31] : [28])
    for (let x = 10; x <= 26; x++) set(g, x, y, c[1], true);
  if (b.plate) {
    for (let y = 20; y <= 36; y++) set(g, 18, y, hi ? c[3] : c[1], true); // ridge / spine
    for (const x of [11, 25])
      for (let y = 19; y <= 22; y++) set(g, x, y, x > 18 ? c[1] : c[3], true); // shoulder rivets
    for (let x = 12; x <= 24; x += 4) set(g, x, 27, c[3], true);
    for (let x = 10; x <= 26; x++) set(g, x, 25, c[0], true); // dark plate line under the chest plate
    for (let x = 10; x <= 26; x++) set(g, x, 32, c[0], true); // dark plate line over the belly plate
    for (let y = 20; y <= 36; y++) set(g, 10, y, c[3], true); // lit left edge
    for (let x = 10; x <= 14; x++) set(g, x, 19, c[3], true); // pauldron top highlights
    for (let x = 22; x <= 26; x++) set(g, x, 19, c[2], true);
  } else {
    for (let y = 20; y <= 30; y += 2) set(g, 18, y, c[0], true); // lace holes
    for (let y = 21; y <= 29; y += 2) {
      set(g, 17, y, c[3], true);
      set(g, 19, y, c[3], true);
    }
  }
}

/** Tassets (plate) or chaps (leather) over the upper legs, below the belt. */
export function paintLegs(g: Grid, colour: number, plate: boolean): void {
  const c = ramp(colour);
  for (let y = 40; y <= 43; y++)
    for (let x = 9; x <= 27; x++) {
      if (g.get(x, y) === NONE) continue;
      const seam = plate ? (x - 11) % 5 === 0 : (x + y) % 6 === 0;
      set(g, x, y, y === 43 ? c[0] : seam ? c[1] : tone(c, 0.7 - (x - 9) * 0.08), true);
    }
}

/** Kite shield on the far-side arm: rim, boss, point at the bottom (cells x 24..32, y 30..48). */
export function paintShield(g: Grid, colour: number, view: FigureView): void {
  const c = ramp(colour);
  const rim = mix(colour, 0xffffff, 0.35);
  const x0 = view === 'back' ? 25 : 24;
  for (let y = 30; y <= 48; y++) {
    const half = y < 40 ? 4 : Math.max(0, 4 - Math.floor((y - 40) / 2));
    const cx = x0 + 4;
    for (let x = cx - half; x <= cx + half; x++) {
      const edge = x === cx - half || x === cx + half || y === 30 || half === 0;
      g.set(x, y, edge ? (x === cx - half ? rim : c[0]) : tone(c, 0.8 - (x - (cx - half)) * 0.2));
    }
  }
  if (view === 'front') {
    for (const [x, y] of [
      [28, 38],
      [29, 38],
      [28, 39],
      [29, 39],
    ] as const)
      g.set(x, y, c[3]);
    for (let y = 32; y <= 46; y++) g.set(28, y, c[1]);
  }
}

/** Amulet: chain over the collar and a small pendant (front only). */
export function paintAmulet(g: Grid, colour: number): void {
  const c = ramp(colour);
  for (const [x, y] of [
    [15, 18],
    [16, 19],
    [17, 20],
    [19, 20],
    [20, 19],
    [21, 18],
  ] as const)
    g.set(x, y, c[1]);
  g.set(18, 21, c[3]);
  g.set(18, 22, c[2]);
  g.set(17, 22, c[2]);
  g.set(18, 23, c[0]);
}
