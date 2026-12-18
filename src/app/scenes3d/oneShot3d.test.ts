import { describe, expect, it } from 'vitest';
import { REAL_ONE_SHOT } from '@render/three';
import { holdsFor, ONE_SHOT_HOLD_MS } from './oneShot3d';

describe('oneShot3d holds', () => {
  it('realistic figures hold longer than the real clips; monsters keep the classic holds', () => {
    const r = holdsFor(true);
    expect(r.attack).toBeGreaterThan(REAL_ONE_SHOT.attack! * 1000);
    expect(r.hit).toBeGreaterThan(REAL_ONE_SHOT.hit! * 1000);
    expect(r.attack).toBe(880);
    expect(holdsFor(false)).toBe(ONE_SHOT_HOLD_MS);
    expect(ONE_SHOT_HOLD_MS).toEqual({ attack: 780, hit: 470 });
  });
});
