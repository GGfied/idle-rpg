import { describe, expect, it } from 'vitest';
import { createRng } from '@core/engine';
import { rollTable } from '@core/utils';
import { resolveDrop } from './combat';
import type { DropTable, DropValue } from './combat';

describe('resolveDrop', () => {
  const cases: [string, DropValue, unknown][] = [
    ['fixed item', { itemId: 'bones', quantity: 1 }, { itemId: 'bones', quantity: 1 }],
    ['degenerate range', { itemId: 'arrow', quantity: [5, 5] }, { itemId: 'arrow', quantity: 5 }],
    ['coin range', { coins: [7, 7] }, { coins: 7 }],
    ['nothing', { nothing: true }, null],
  ];
  it.each(cases)('%s', (_n, value, expected) => {
    expect(resolveDrop(createRng(1), value)).toEqual(expected);
  });

  it('ranges stay inclusive and in bounds; works with rollTable', () => {
    const table: DropTable = [{ weight: 1, value: { coins: [3, 6] } }];
    const rng = createRng(42);
    for (let i = 0; i < 50; i++) {
      const r = resolveDrop(rng, rollTable(rng, table));
      expect(r).not.toBeNull();
      const c = (r as { coins: number }).coins;
      expect(c).toBeGreaterThanOrEqual(3);
      expect(c).toBeLessThanOrEqual(6);
    }
  });
});
