import { describe, expect, it } from 'vitest';
import hud from '@app/ui/Hud.tsx?raw';

describe('Hud tab strip', () => {
  it('uses the shared TabButtons and no extra sheet title (panels own their heading)', () => {
    expect(hud).toContain('<TabButtons');
    expect(hud).not.toContain('sheet-title');
  });
});
