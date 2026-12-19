import { describe, expect, it } from 'vitest';
import {
  NPC_MARKER_KINDS,
  npcMarkerSource,
  npcMarkerSvg,
  type NpcMarkerKind,
} from './npcMarkerIcons';

describe('npcMarkerSource', () => {
  it('has a memoised, distinct SVG data url per kind', () => {
    const urls = new Set<string>();
    for (const k of NPC_MARKER_KINDS) {
      const s = npcMarkerSource(k)!;
      expect(s.url.startsWith('data:image/svg+xml')).toBe(true);
      expect(s.key).toBe(`npcmarker_${k}`);
      expect(npcMarkerSource(k)).toBe(s);
      expect(decodeURIComponent(s.url)).toContain('viewBox="0 0 32 32"');
      urls.add(s.url);
    }
    expect(urls.size).toBe(4);
  });
  it('only quest kinds float overhead; quest icons are yellow', () => {
    expect(npcMarkerSource('questAvailable')!.overhead).toBe(true);
    expect(npcMarkerSource('questHandIn')!.overhead).toBe(true);
    expect(npcMarkerSource('shop')!.overhead).toBe(false);
    expect(npcMarkerSource('bank')!.overhead).toBe(false);
    expect(npcMarkerSource('questAvailable')!.color).toBe(0xffd93b);
    expect(npcMarkerSvg('questHandIn')).toContain('#ffd93b');
  });
  it('unknown kind has no source', () => {
    expect(npcMarkerSource('nope' as NpcMarkerKind)).toBeUndefined();
  });
});
