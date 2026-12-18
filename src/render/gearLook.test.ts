import { describe, expect, it } from 'vitest';
import { figureLowerArmRects, figureRects, paintFigure } from './figureArt';
import { PLAYER_LOOK, PLAYER_LOOKS } from './figureLooks';
import { lookWithGear } from './gearLook';
import { parseGear, TIER_COLORS } from './gearParse';

const BRONZE = {
  head: 'bronze_helm',
  body: 'bronze_platebody',
  legs: 'bronze_platelegs',
  shield: 'bronze_kiteshield',
};
/** Cells that differ between two paints of the same view. */
const diff = (a: Int32Array, b: Int32Array): number[] => [...a.keys()].filter((i) => a[i] !== b[i]);
const rows = (cells: number[]): number[] => cells.map((i) => Math.floor(i / 36));

describe('parseGear', () => {
  it.each([
    ['iron_sword', 'weapon', 'sword', 'iron'],
    ['bronze_helm', 'head', 'helm', 'bronze'],
    ['leather_hood', 'head', 'hood', 'leather'],
    ['steel_platebody', 'body', 'platebody', 'steel'],
    ['leather_body', 'body', 'body', 'leather'],
    ['iron_platelegs', 'legs', 'platelegs', 'iron'],
    ['leather_chaps', 'legs', 'chaps', 'leather'],
    ['leather_gloves', 'hands', 'gloves', 'leather'],
    ['leather_boots', 'feet', 'boots', 'leather'],
    ['iron_kiteshield', 'shield', 'kiteshield', 'iron'],
  ])('%s -> %s/%s', (id, slot, piece, tier) => {
    expect(parseGear(id)).toEqual({ tier, piece, slot, color: TIER_COLORS[tier] });
  });
  it('rejects unknown tiers, pieces and tier/piece mismatches', () => {
    for (const id of [
      'nope',
      'gold_helm',
      'bronze_nothing',
      'bronze_boots',
      'leather_helm',
      'toString_helm',
    ])
      expect(parseGear(id)).toBeNull();
  });
});

describe('lookWithGear', () => {
  it('no gear returns the base look itself', () => {
    expect(lookWithGear(PLAYER_LOOK, {})).toBe(PLAYER_LOOK);
    expect(lookWithGear(PLAYER_LOOK, { head: null, weapon: 'iron_sword', ring: 'x' })).toBe(
      PLAYER_LOOK,
    );
  });
  it('same combo is cached (same object), a different combo is not', () => {
    const a = lookWithGear(PLAYER_LOOK, BRONZE);
    expect(lookWithGear(PLAYER_LOOK, { ...BRONZE })).toBe(a);
    expect(lookWithGear(PLAYER_LOOK, { ...BRONZE, cape: 'red_cape' })).not.toBe(a);
    expect(lookWithGear(PLAYER_LOOKS.player_f, BRONZE)).not.toBe(a);
  });
  it('recolours the rig parts and carries body-layer gear', () => {
    const l = lookWithGear(PLAYER_LOOK, {
      ...BRONZE,
      feet: 'leather_boots',
      hands: 'leather_gloves',
    });
    expect(l.top).toBe(TIER_COLORS.bronze);
    expect(l.boots).toBe(TIER_COLORS.leather);
    expect(l.gloves).toBe(TIER_COLORS.leather);
    expect(l.gear).toMatchObject({
      head: { piece: 'helm' },
      body: { plate: true },
      legs: { plate: true },
    });
    expect(l.gear?.shield).toBe(TIER_COLORS.bronze);
    expect(l.rigArms && l.rigUpperArms && l.rigLegs).toBe(true);
  });
  it('gloves colour the hand of the rig lower arm', () => {
    const base = figureLowerArmRects(PLAYER_LOOK, false);
    const l = lookWithGear(PLAYER_LOOK, { hands: 'iron_gloves' });
    expect(l.gloves).toBeUndefined(); // metal gloves are not a piece
    const g = lookWithGear(PLAYER_LOOK, { hands: 'leather_gloves' });
    const rects = figureLowerArmRects(g, false);
    expect(rects.some((r) => r.color === TIER_COLORS.leather)).toBe(true);
    expect(base.some((r) => r.color === TIER_COLORS.leather)).toBe(false);
  });
});

describe('figure with a full bronze set', () => {
  const base = paintFigure(PLAYER_LOOK, 'front');
  const worn = paintFigure(lookWithGear(PLAYER_LOOK, BRONZE), 'front');
  const changed = diff(base, worn);
  it('draws the head, body and shield layers; the unarmoured figure is unchanged', () => {
    const r = rows(changed);
    expect(r.some((y) => y <= 7)).toBe(true); // helmet
    expect(r.some((y) => y >= 19 && y <= 36)).toBe(true); // body
    expect(r.some((y) => y >= 40 && y <= 43)).toBe(true); // tassets (legs)
    const shieldCells = changed.filter((i) => i % 36 >= 28 && Math.floor(i / 36) >= 38);
    expect(shieldCells.length).toBeGreaterThan(5); // shield, far side
    expect(paintFigure(PLAYER_LOOK, 'front')).toEqual(base);
  });
  it('cape draws behind (front: only edges) and over (back) the body; amulet is front only', () => {
    const cape = lookWithGear(PLAYER_LOOK, { cape: 'red_cape' });
    const back = diff(paintFigure(PLAYER_LOOK, 'back'), paintFigure(cape, 'back'));
    const front = diff(base, paintFigure(cape, 'front'));
    expect(back.length).toBeGreaterThan(front.length);
    const neck = lookWithGear(PLAYER_LOOK, { neck: 'amulet' });
    expect(diff(base, paintFigure(neck, 'front')).length).toBeGreaterThan(0);
    expect(diff(paintFigure(PLAYER_LOOK, 'back'), paintFigure(neck, 'back'))).toEqual([]);
  });
  it('rects are produced per combo and re-equips reuse the cached look', () => {
    const a = lookWithGear(PLAYER_LOOK, BRONZE);
    expect(figureRects(a, 'front').length).toBeGreaterThan(
      figureRects(PLAYER_LOOK, 'front').length / 2,
    );
    expect(lookWithGear(PLAYER_LOOK, BRONZE)).toBe(a);
  });
});

describe('wayfarers_cape', () => {
  it('is teal, distinct from the default red and tier capes', () => {
    const w = lookWithGear(PLAYER_LOOK, { cape: 'wayfarers_cape' });
    const red = lookWithGear(PLAYER_LOOK, { cape: 'red_cape' });
    const iron = lookWithGear(PLAYER_LOOK, { cape: 'iron_cape' });
    expect(w.gear?.cape).toBe(0x1f9a92);
    expect(w.gear?.cape).not.toBe(red.gear?.cape);
    expect(w.gear?.cape).not.toBe(iron.gear?.cape);
  });
});
