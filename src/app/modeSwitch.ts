import type { AppStore } from '@app/store';
import type { Minimap3d } from '@app/minimap3d';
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
  /** Told the 3D minimap provider of the live handle (null in 2D mode and on destroy). */
  onMinimap: (provider: Minimap3d | null) => void = () => undefined,
): ModeSwitch {
  const wanted = (): WorldMode => (store.getState().prefs.world3d ? '3d' : '2d');
  let mode = wanted();
  let current = make[mode](parent);
  onMinimap(current.minimap3d ?? null);
  const unsubscribe = store.subscribe(() => {
    const next = wanted();
    if (next === mode) return;
    current.destroy();
    mode = next;
    onMinimap(null);
    current = make[mode](parent);
    onMinimap(current.minimap3d ?? null);
  });
  return {
    mode: () => mode,
    handle: () => current,
    destroy: () => {
      unsubscribe();
      onMinimap(null);
      current.destroy();
    },
  };
}
