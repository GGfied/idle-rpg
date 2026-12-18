import { describe, expect, it } from 'vitest';
import { paintFigure } from './figureArt';
import { NPC_LOOKS } from './figureLooks';
import { portraitUrl } from './portrait';

const NEW = ['village_guide', 'quarry_foreman', 'guild_clerk'] as const;

describe('C2c NPC looks', () => {
  it('resolve and paint a distinct figure from both sides', () => {
    for (const k of NEW) {
      expect(NPC_LOOKS[k]).toBeDefined();
      for (const view of ['front', 'back'] as const) {
        expect(paintFigure(NPC_LOOKS[k], view).some((c) => c >= 0)).toBe(true);
        for (const o of Object.keys(NPC_LOOKS).filter((x) => x !== k))
          expect(paintFigure(NPC_LOOKS[k], view)).not.toEqual(
            paintFigure(NPC_LOOKS[o as keyof typeof NPC_LOOKS], view),
          );
      }
    }
  });

  it('foreman wears a yellow hard cap, clerk a navy brass-buttoned coat, guide a green tunic', () => {
    expect(NPC_LOOKS.quarry_foreman.gear?.head).toEqual({ piece: 'helm', color: 0xf2c21a });
    expect(NPC_LOOKS.guild_clerk.outfit).toBe('coat');
    expect(NPC_LOOKS.guild_clerk.metal).toBeDefined();
    const g = NPC_LOOKS.village_guide.top;
    expect((g >> 8) & 255).toBeGreaterThan(Math.max((g >> 16) & 255, g & 255));
  });

  it('portraits render', () => {
    for (const k of NEW) expect(portraitUrl(k, 48).startsWith('data:image/png')).toBe(true);
  });
});
