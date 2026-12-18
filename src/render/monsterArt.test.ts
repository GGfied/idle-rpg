import { describe, expect, it } from 'vitest';
import {
  MONSTER_ANIMS,
  MONSTER_ART,
  MONSTER_MODEL_KEYS,
  MONSTER_SIDES,
  monsterExtent,
  monsterRects,
  paintMonster,
} from './monsterArt';
import type { MonsterAnim } from './monsterArt';

const ANIMS = Object.keys(MONSTER_ANIMS) as MonsterAnim[];
const signature = (key: (typeof MONSTER_MODEL_KEYS)[number], a: MonsterAnim, f: number): string =>
  monsterRects(key, a, f, 'front')
    .map((r) => `${r.x},${r.y},${r.w},${r.h},${r.color}`)
    .join(';');

describe('monster art', () => {
  it('has art for the ten monsters with the def sizes', () => {
    // Pinned by hand (render cannot import features): a pin against MONSTERS belongs in an app/ test.
    const sizes = { cow: 2, hill_boar: 2 } as Record<string, number>;
    expect([...MONSTER_MODEL_KEYS].sort()).toEqual([
      'bandit',
      'cave_bat',
      'chicken',
      'cow',
      'giant_spider',
      'goblin',
      'hill_boar',
      'rat',
      'skeleton',
      'wolf',
    ]);
    for (const k of MONSTER_MODEL_KEYS) expect(MONSTER_ART[k].size).toBe(sizes[k] ?? 1);
  });

  it('paints every state, frame and side with visible pixels', () => {
    for (const key of MONSTER_MODEL_KEYS) {
      for (const a of ANIMS) {
        for (let f = 0; f < MONSTER_ANIMS[a]; f++) {
          for (const side of MONSTER_SIDES) {
            const rects = monsterRects(key, a, f, side);
            expect(rects.length, `${key} ${a} ${f} ${side}`).toBeGreaterThan(10);
            const area = rects.reduce((s, r) => s + r.w * r.h, 0);
            expect(area, `${key} ${a} ${f}`).toBeGreaterThan(20);
          }
        }
      }
    }
  });

  it('frames of one animation differ (walk and attack actually move)', () => {
    for (const key of MONSTER_MODEL_KEYS) {
      for (const a of ['idle', 'walk', 'attack', 'death'] as const) {
        const sigs = new Set<string>();
        for (let f = 0; f < MONSTER_ANIMS[a]; f++) sigs.add(signature(key, a, f));
        expect(sigs.size, `${key} ${a}`).toBe(MONSTER_ANIMS[a]);
      }
      expect(signature(key, 'hit', 0)).not.toBe(signature(key, 'idle', 0));
    }
  });

  it('death ends lying down: lower than standing, within the grid', () => {
    for (const key of MONSTER_MODEL_KEYS) {
      const stand = monsterExtent(key).up;
      const top = Math.max(...monsterRects(key, 'death', 2, 'front').map((r) => -r.y));
      expect(top, key).toBeLessThan(stand * 0.75);
      const g = paintMonster(key, 'death', 2, 'front');
      expect(g.c.some((c) => c >= 0)).toBe(true);
    }
  });

  it('silhouettes are distinct between monsters', () => {
    const seen = new Set<string>();
    for (const key of MONSTER_MODEL_KEYS) seen.add(signature(key, 'idle', 0));
    expect(seen.size).toBe(MONSTER_MODEL_KEYS.length);
  });

  it('size-2 monsters are drawn wider than size-1 ones', () => {
    expect(monsterExtent('cow').radius).toBeGreaterThan(monsterExtent('chicken').radius * 2);
    expect(monsterExtent('hill_boar').radius).toBeGreaterThan(monsterExtent('wolf').radius);
  });
});
