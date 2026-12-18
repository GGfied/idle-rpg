import { describe, expect, it } from 'vitest';
import { paintFigure } from './figureArt';
import { NPC_LOOKS } from './figureLooks';

describe('arms_trader look', () => {
  const look = NPC_LOOKS.arms_trader;
  const without = { ...look, apron: undefined, beard: undefined };

  it('wears an apron and a beard that change the front painting', () => {
    expect(look.apron).toBeDefined();
    expect(look.beard).toBeDefined();
    const a = paintFigure(look, 'front');
    const b = paintFigure(without, 'front');
    expect(a.some((c, i) => c !== b[i])).toBe(true);
  });

  it('the apron adds leather-brown pixels to the torso, and straps show from behind', () => {
    const brownish = (c: number): boolean => c >= 0 && ((c >> 16) & 255) > (c & 255) + 20;
    const count = (g: Int32Array): number => g.reduce((n, c) => n + (brownish(c) ? 1 : 0), 0);
    expect(count(paintFigure(look, 'front'))).toBeGreaterThan(
      count(paintFigure(without, 'front')) + 40,
    );
    expect(paintFigure(look, 'back').some((c, i) => c !== paintFigure(without, 'back')[i])).toBe(
      true,
    );
  });
});
