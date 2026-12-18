import { describe, expect, it, vi } from 'vitest';
import { PLAYER_LOOKS } from '@render/index';
import {
  applyPlayerLook,
  lookIdFromPrefs,
  shownLookFor,
  syncPlayerLook,
} from '@app/scenes/playerLook';

function targets() {
  return { view: { setLook: vi.fn() }, rebuildAnimator: vi.fn() };
}

describe('player look pref -> live view', () => {
  it('maps the pref to a look id, falling back to male for unknown or missing', () => {
    expect(lookIdFromPrefs({ playerLook: 'player_f' })).toBe('player_f');
    expect(lookIdFromPrefs({ playerLook: 'player' })).toBe('player');
    expect(lookIdFromPrefs({ playerLook: 'dragon' })).toBe('player');
    expect(lookIdFromPrefs({})).toBe('player');
    expect(lookIdFromPrefs({ playerLook: '__proto__' })).toBe('player');
  });

  it('a switch calls setLook and rebuilds the animator with the same look', () => {
    const t = targets();
    const now = applyPlayerLook({ playerLook: 'player_f' }, 'player', t);
    expect(now).toBe('player_f');
    expect(t.view.setLook).toHaveBeenCalledExactlyOnceWith(PLAYER_LOOKS.player_f);
    expect(t.rebuildAnimator).toHaveBeenCalledExactlyOnceWith(PLAYER_LOOKS.player_f);
  });

  it('an unchanged pref touches nothing (every other pref change passes through here)', () => {
    const t = targets();
    expect(applyPlayerLook({ playerLook: 'player' }, 'player', t)).toBe('player');
    expect(applyPlayerLook({ playerLook: 'bogus' }, 'player', t)).toBe('player');
    expect(t.view.setLook).not.toHaveBeenCalled();
    expect(t.rebuildAnimator).not.toHaveBeenCalled();
  });

  it('switching back to male works', () => {
    const t = targets();
    expect(applyPlayerLook({ playerLook: 'player' }, 'player_f', t)).toBe('player');
    expect(t.view.setLook).toHaveBeenCalledWith(PLAYER_LOOKS.player);
  });
});

describe('worn gear -> live look', () => {
  const none = {
    weapon: null,
    shield: null,
    head: null,
    body: null,
    legs: null,
    hands: null,
    feet: null,
    neck: null,
    ring: null,
    cape: null,
  };

  it('equipping a bronze platebody changes the look once; re-equipping the same does not rebuild', () => {
    const t = targets();
    const bare = shownLookFor('player', none);
    expect(bare.look).toBe(PLAYER_LOOKS.player);
    const worn = { ...none, body: 'bronze_platebody' };
    const on = syncPlayerLook({ playerLook: 'player' }, worn, bare, t);
    expect(on.look).not.toBe(bare.look);
    expect(t.view.setLook).toHaveBeenCalledExactlyOnceWith(on.look);
    expect(t.rebuildAnimator).toHaveBeenCalledExactlyOnceWith(on.look);
    const again = syncPlayerLook({ playerLook: 'player' }, { ...worn }, on, t);
    expect(again.look).toBe(on.look);
    expect(t.rebuildAnimator).toHaveBeenCalledTimes(1);
  });

  it('a look id switch keeps the gear', () => {
    const t = targets();
    const worn = { ...none, body: 'bronze_platebody' };
    const on = shownLookFor('player', worn);
    const f = syncPlayerLook({ playerLook: 'player_f' }, worn, on, t);
    expect(f.id).toBe('player_f');
    expect(t.rebuildAnimator).toHaveBeenCalledTimes(1);
  });
});
