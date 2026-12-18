/**
 * Registry of module-level THREE resources (materials, geometries, textures, lazy caches).
 * three registers 'dispose' listeners (closures holding the WebGLRenderer) on everything a renderer
 * draws, so a module-level resource that outlives a world pins that world's renderer. world.dispose()
 * calls disposeSharedResources(); eager resources are reusable afterwards (three re-uploads on next
 * use), lazy caches are emptied and re-created by their getters.
 */
interface Disposable {
  dispose(): void;
}

const tracked = new Set<Disposable>();
const resets: (() => void)[] = [];

/** Register an eagerly created module-level resource; returns it. */
export function trackShared<T extends Disposable>(r: T): T {
  tracked.add(r);
  return r;
}

/** Register a callback that releases and forgets a lazily built cache. */
export function onSharedReset(fn: () => void): void {
  resets.push(fn);
}

/** Dispose every values() entry of a cache map and empty it (for use inside onSharedReset). */
export function clearDisposableMap(m: Map<unknown, Disposable>): void {
  for (const v of m.values()) v.dispose();
  m.clear();
}

export function disposeSharedResources(): void {
  for (const r of tracked) r.dispose();
  for (const fn of resets) fn();
}

/** Test hook: the eager resources currently registered. */
export const sharedTracked = (): Disposable[] => [...tracked];
