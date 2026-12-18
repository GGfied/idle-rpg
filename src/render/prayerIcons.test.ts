import { describe, expect, it } from 'vitest';
import { prayerIconIds, prayerIconSource, prayerIconSvg } from './prayerIcons';

// Hardcoded: render may not import features. Mirrors features/skills/prayer data ids.
const PRAYER_IDS = [
  'stone_ward',
  'iron_ward',
  'oak_arm',
  'ironbark_arm',
  'keen_edge',
  'razor_edge',
  'quick_mend',
  'keepsake',
];

describe('prayer icons', () => {
  it('has exactly one picture per prayer id, keyed prayer_<id>', () => {
    expect(prayerIconIds().sort()).toEqual([...PRAYER_IDS].sort());
    const urls = new Set<string>();
    for (const id of PRAYER_IDS) {
      const s = prayerIconSource(id)!;
      expect(s.key).toBe(`prayer_${id}`);
      expect(s.url.startsWith('data:image/svg+xml')).toBe(true);
      urls.add(s.url);
    }
    expect(urls.size).toBe(PRAYER_IDS.length);
    expect(prayerIconSource('nope')).toBeUndefined();
  });
  it('every caller (HUD, world) gets the same source object', () => {
    for (const id of PRAYER_IDS) expect(prayerIconSource(id)).toBe(prayerIconSource(id));
  });
  it('locked variant is the same drawing, greyed', () => {
    for (const id of PRAYER_IDS) {
      const s = prayerIconSource(id)!;
      expect(s.lockedUrl).not.toBe(s.url);
      const plain = prayerIconSvg(id)!;
      const locked = prayerIconSvg(id, true)!;
      expect(locked).toContain('saturate');
      expect(plain).not.toContain('saturate');
      expect(locked).toContain(plain.slice(plain.indexOf('<circle'), -'</svg>'.length));
    }
  });
  it('tier 1 and tier 2 of a pair differ (shape, rim, pips)', () => {
    for (const [a, b] of [
      ['stone_ward', 'iron_ward'],
      ['oak_arm', 'ironbark_arm'],
      ['keen_edge', 'razor_edge'],
    ] as const) {
      expect(prayerIconSource(a)!.tier).toBe(1);
      expect(prayerIconSource(b)!.tier).toBe(2);
      expect(prayerIconSvg(a)).not.toBe(prayerIconSvg(b));
    }
  });
});
