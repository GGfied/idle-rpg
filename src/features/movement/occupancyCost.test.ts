import { describe, expect, it } from 'vitest';
import { gridFromAscii, makeCtx } from '@test-utils/index';
import {
  createMovementState,
  occupiedFromSet,
  searchStats,
  setPath,
  tickMovement,
  type MovementState,
} from './index';

const t = (x: number, y: number) => ({ x, y });
const occ = (w: number, ...tiles: { x: number; y: number }[]) =>
  occupiedFromSet(new Set(tiles.map((p) => p.y * w + p.x)), w);

/** Big open arena so an unbounded search would explore thousands of nodes. */
const arena = (size: number) => gridFromAscii(Array.from({ length: size }, () => '.'.repeat(size)));

const run = (
  s: MovementState,
  ticks: number,
  g: ReturnType<typeof arena>,
  o: ReturnType<typeof occ>,
) => {
  let state = s;
  const before = searchStats.expanded;
  for (let i = 0; i < ticks; i++) state = tickMovement(state, makeCtx(), g, { occupied: o }).state;
  return { state, expanded: searchStats.expanded - before };
};

describe('occupant re-path cost', () => {
  it('a boxed-in player does bounded A* work over 20 ticks and keeps its path', () => {
    const g = arena(80);
    // Player at (40,40) fully ringed by occupants; the route east is blocked on every side.
    const ring = [-1, 0, 1]
      .flatMap((dx) => [-1, 0, 1].map((dy) => t(40 + dx, 40 + dy)))
      .filter((p) => !(p.x === 40 && p.y === 40));
    const s = setPath(createMovementState(t(40, 40)), [t(41, 40), t(42, 40), t(43, 40)]);
    const r = run(s, 20, g, occ(80, ...ring));
    expect(r.state.position).toEqual(t(40, 40));
    expect(r.state.path).toHaveLength(3);
    // Unbounded: ~6400 per tick. Bounded + backoff: a handful of capped searches.
    expect(r.expanded).toBeLessThanOrEqual(5 * (120 + 12 * 3));
  });

  it('backs off: searches only every few ticks while boxed in', () => {
    const g = arena(30);
    const ring = [t(1, 0), t(0, 1), t(1, 1)];
    const s = setPath(createMovementState(t(0, 0)), [t(1, 0), t(2, 0)]);
    const r4 = run(s, 4, g, occ(30, ...ring));
    const r1 = run(s, 1, g, occ(30, ...ring));
    expect(r4.expanded).toBe(r1.expanded);
  });

  it('still routes around an occupant when a route exists', () => {
    const g = arena(10);
    const s = setPath(createMovementState(t(0, 5)), [t(1, 5), t(2, 5), t(3, 5)]);
    const r = tickMovement(s, makeCtx(), g, { occupied: occ(10, t(1, 5)) });
    expect(r.state.path.length).toBeGreaterThan(0);
    expect(r.state.path.at(-1)).toEqual(t(3, 5));
  });

  it('proceeds once the occupant leaves, even during cooldown', () => {
    const g = arena(10);
    const s = setPath(createMovementState(t(0, 0)), [t(1, 0)]);
    const ring = [t(1, 0), t(0, 1), t(1, 1)];
    const waited = tickMovement(s, makeCtx(), g, { occupied: occ(10, ...ring) }).state;
    expect(waited.position).toEqual(t(0, 0));
    const go = tickMovement(waited, makeCtx(), g, { occupied: occ(10) }).state;
    expect(go.position).toEqual(t(1, 0));
  });
});
