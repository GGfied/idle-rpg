import { describe, expect, it, vi } from 'vitest';
import { createLatestCell } from '@app/ui/providerCell';

describe('latest cell', () => {
  it('handler uses the latest provider after it changes', () => {
    const a = { id: 'A' };
    const b = { id: 'B' };
    const cell = createLatestCell<{ id: string } | null>(a);
    const onA = vi.fn();
    const onB = vi.fn();
    const handler = (fn: (p: { id: string }) => void): void => {
      cell.with((p) => p && fn(p));
    };
    const g0 = cell.track(a);
    cell.track(b);
    expect(cell.generation).toBeGreaterThan(g0);
    handler((p) => (p === a ? onA() : onB()));
    expect(onB).toHaveBeenCalledTimes(1);
    expect(onA).not.toHaveBeenCalled();
  });
  it('does not bump generation for the same value', () => {
    const cell = createLatestCell<number>(1);
    expect(cell.track(1)).toBe(0);
  });
});
