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

  it('keeps one store subscription and one live handle across many toggles, none after destroy', () => {
    let subs = 0;
    let live = 0;
    let state = { prefs: { world3d: false } };
    const fns = new Set<() => void>();
    const store = {
      getState: () => state,
      subscribe: (f: () => void) => {
        subs++;
        fns.add(f);
        return () => {
          subs--;
          fns.delete(f);
        };
      },
    } as unknown as AppStore;
    const make = (): GameHandle => {
      live++;
      return { destroy: () => void live-- };
    };
    const sw = createModeSwitch({} as HTMLElement, store, { '2d': make, '3d': make });
    for (let i = 0; i < 10; i++) {
      state = { prefs: { world3d: i % 2 === 0 } };
      fns.forEach((f) => f());
      expect([subs, live]).toEqual([1, 1]);
    }
    sw.destroy();
    expect([subs, live]).toEqual([0, 0]);
  });

  it('publishes the 3D minimap provider in 3D mode and null after switching to 2D', () => {
    const f = fakeStore(true);
    const provider = { render: vi.fn(), yaw: vi.fn() };
    const seen: unknown[] = [];
    const sw = createModeSwitch(
      {} as HTMLElement,
      f.store,
      {
        '2d': (): GameHandle => ({ destroy: vi.fn() }),
        '3d': (): GameHandle => ({ destroy: vi.fn(), minimap3d: provider }),
      },
      (m) => seen.push(m),
    );
    expect(seen.at(-1)).toBe(provider);
    f.set(false);
    expect(seen.at(-1)).toBeNull();
    f.set(true);
    expect(seen.at(-1)).toBe(provider);
    sw.destroy();
    expect(seen.at(-1)).toBeNull();
  });
});
