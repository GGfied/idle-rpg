/**
 * Holds the latest value of a prop without closing over it. Closures created in a React render
 * share one scope, so a handler that sits next to a captured `provider` pins it (and the disposed
 * 3D world behind it) in the alternate fiber. Reading through a cell keeps stale closures clean.
 */
export interface LatestCell<T> {
  current: T;
  /** Bumps whenever `track` sees a different value; use it as an effect dependency. */
  generation: number;
  track(value: T): number;
  /** Run `fn` with the latest value at call time. */
  with<R>(fn: (value: T) => R): R;
}

export function createLatestCell<T>(initial: T): LatestCell<T> {
  const cell: LatestCell<T> = {
    current: initial,
    generation: 0,
    track(value) {
      if (!Object.is(cell.current, value)) {
        cell.current = value;
        cell.generation += 1;
      }
      return cell.generation;
    },
    with: (fn) => fn(cell.current),
  };
  return cell;
}
