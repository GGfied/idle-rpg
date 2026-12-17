import type { AppStore } from '@app/store';
import type { GameHandle } from '@app/scenes/createGame';

export type WorldMode = '2d' | '3d';

export interface ModeSwitch {
  mode(): WorldMode;
  handle(): GameHandle;
  destroy(): void;
}

/** Keeps exactly one world view mounted in `parent`, following `prefs.world3d`. */
export function createModeSwitch(
  parent: HTMLElement,
  store: AppStore,
  make: { '2d': (parent: HTMLElement) => GameHandle; '3d': (parent: HTMLElement) => GameHandle },
): ModeSwitch {
  const wanted = (): WorldMode => (store.getState().prefs.world3d ? '3d' : '2d');
  let mode = wanted();
  let current = make[mode](parent);
  const unsubscribe = store.subscribe(() => {
    const next = wanted();
    if (next === mode) return;
    current.destroy();
    mode = next;
    current = make[mode](parent);
  });
  return {
    mode: () => mode,
    handle: () => current,
    destroy: () => {
      unsubscribe();
      current.destroy();
    },
  };
}
