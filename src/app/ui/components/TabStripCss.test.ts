import { describe, expect, it } from 'vitest';
import hud from '@app/ui/Hud.tsx?raw';

describe('Hud tab strip', () => {
  it('uses the shared TabButtons and a sheet title', () => {
    expect(hud).toContain('<TabButtons');
    expect(hud).toContain('sheet-title');
  });
});
