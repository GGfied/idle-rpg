import { isTouchDevice, prewarmTextures } from '@render/three';

interface PrewarmDeps {
  isTouch?: () => boolean;
  prewarm?: (touch: boolean) => void;
  idle?: (cb: () => void) => void;
}

const defaultIdle = (cb: () => void): void => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(cb);
  else setTimeout(cb, 200);
};

/** Bake the 3D texture atlases once the browser is idle after first paint, so the first 3D frame is not the bake. */
export function schedulePrewarm(deps: PrewarmDeps = {}): void {
  const idle = deps.idle ?? defaultIdle;
  const prewarm = deps.prewarm ?? prewarmTextures;
  const isTouch = deps.isTouch ?? isTouchDevice;
  idle(() => prewarm(isTouch()));
}
