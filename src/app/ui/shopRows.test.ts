import { describe, expect, it } from 'vitest';
import { sellRows } from './shopRows';

describe('sellRows', () => {
  it('merges stacks and keeps only items the shop buys', () => {
    const shop = { items: [], sellPrice: (id: string) => (id === 'logs' ? 2 : undefined) };
    const rows = sellRows(
      shop,
      [
        { itemId: 'logs', quantity: 2 },
        null,
        { itemId: 'logs', quantity: 3 },
        { itemId: 'bones', quantity: 1 },
      ],
      (id) => id,
    );
    expect(rows).toEqual([{ itemId: 'logs', name: 'logs', quantity: 5, sellPrice: 2 }]);
  });
});
