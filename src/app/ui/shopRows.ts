import type { ItemStack } from '@core/inventory';
import type { ShopSellRow, ShopStockRow } from '@app/ui/components/ShopView';

interface ShopData {
  items: readonly { itemId: string; stock: number; buyPrice: number }[];
  sellPrice(itemId: string): number | undefined;
}

export function stockRows(
  shop: ShopData,
  nameOf: (id: string) => string,
  lockOf: (id: string) => string | null,
  stockLockOf: (id: string) => string | null = () => null,
): ShopStockRow[] {
  return shop.items.map((i) => ({
    ...i,
    name: nameOf(i.itemId),
    requirement: lockOf(i.itemId),
    locked: stockLockOf(i.itemId),
  }));
}

/** Inventory stacks merged per item, keeping only what the shop buys. */
export function sellRows(
  shop: ShopData,
  slots: readonly (ItemStack | null | undefined)[],
  nameOf: (id: string) => string,
): ShopSellRow[] {
  const totals = new Map<string, number>();
  for (const s of slots) if (s) totals.set(s.itemId, (totals.get(s.itemId) ?? 0) + s.quantity);
  const rows: ShopSellRow[] = [];
  for (const [itemId, quantity] of totals) {
    const sellPrice = shop.sellPrice(itemId);
    if (sellPrice !== undefined) rows.push({ itemId, name: nameOf(itemId), quantity, sellPrice });
  }
  return rows;
}
