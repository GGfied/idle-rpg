import { describe, expect, it, vi } from 'vitest';
import type { AppStore } from '@app/store';
import type { GameHandle } from '@app/scenes/createGame';
import { createModeSwitch } from './modeSwitch';

function fakeStore(world3d: boolean) {
  let state = { prefs: { world3d } };
  const subs = new Set<() => void>();
  return {
    store: {
      getState: () => state,
      subscribe: (f: () => void) => (subs.add(f), () => subs.delete(f)),
    } as unknown as AppStore,
    set(v: boolean) {
      state = { prefs: { world3d: v } };
      subs.forEach((f) => f());
    },
    poke() {
      state = { ...state };
      subs.forEach((f) => f());
    },
  };
}

describe('createModeSwitch', () => {
  it('swaps 2D for 3D and back, destroying the old handle each time', () => {
    const f = fakeStore(false);
    const destroy2 = vi.fn();
    const destroy3 = vi.fn();
    const make2 = vi.fn((): GameHandle => ({ destroy: destroy2 }));
    const make3 = vi.fn((): GameHandle => ({ destroy: destroy3 }));
    const sw = createModeSwitch({} as HTMLElement, f.store, { '2d': make2, '3d': make3 });
    expect(sw.mode()).toBe('2d');
    f.poke();
    expect(make3).not.toHaveBeenCalled();
    f.set(true);
    expect(destroy2).toHaveBeenCalledTimes(1);
    expect(make3).toHaveBeenCalledTimes(1);
    expect(sw.mode()).toBe('3d');
    f.set(false);
    expect(destroy3).toHaveBeenCalledTimes(1);
    expect(make2).toHaveBeenCalledTimes(2);
    sw.destroy();
    expect(destroy2).toHaveBeenCalledTimes(2);
  });
});
