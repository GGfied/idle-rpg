import { describe, expect, it } from 'vitest';
import { COMBAT_GEAR_ITEMS, HAMMER_ITEMS } from '@core/equipment';
import { addItem, countItem, createInventory, INVENTORY_SIZE } from '@core/inventory';
import { createItemRegistry, defineItems } from '@core/items';
import {
  SHOPS,
  buy,
  defaultShops,
  deserializeShops,
  listedItems,
  priceOf,
  sell,
  stockFactor,
  tickShops,
} from './index';
import type { ShopCtx } from './index';

const items = createItemRegistry([
  ...COMBAT_GEAR_ITEMS,
  ...HAMMER_ITEMS,
  ...defineItems([
    { id: 'bronze_bar', name: 'Bronze bar', examine: 'x', value: 10, stackable: true },
    { id: 'steel_bar', name: 'Steel bar', examine: 'x', value: 50, stackable: true },
  ]),
  ...defineItems(
    ['iron_axe', 'iron_pickaxe', 'trout', 'cooked_beef'].map((id) => ({
      id,
      name: id,
      examine: 'x',
      value: 30,
      stackable: false,
    })),
  ),
  ...defineItems([{ id: 'logs', name: 'Logs', examine: 'x', value: 4, stackable: false }]),
]);
const ctx: ShopCtx = { shops: SHOPS, items };
const S = 'village_arms';
const fresh = () => defaultShops(SHOPS);
const inv = (id?: string, n = 1) => {
  const base = createInventory();
  return id ? (addItem(base, items, id, n) as { ok: true; value: typeof base }).value : base;
};

describe('shops', () => {
  it('buy happy path: pays, stocks down, item arrives, events', () => {
    const r = buy(fresh(), { coins: 100 }, inv(), S, 'bronze_dagger', 2, ctx);
    if (!r.ok) throw new Error(r.error);
    expect(r.value.wallet.coins).toBe(80);
    expect(r.value.shopState.stock[S]?.bronze_dagger).toBe(3);
    expect(countItem(r.value.inventory, 'bronze_dagger')).toBe(2);
    expect(r.value.events.map((e) => e.type)).toEqual(['itemBought', 'coinsChanged']);
  });

  it('buy errors', () => {
    const f = fresh();
    const e = (r: ReturnType<typeof buy>) => (r.ok ? 'ok' : r.error);
    expect(e(buy(f, { coins: 1 }, inv(), S, 'bronze_dagger', 1, ctx))).toBe('insufficientFunds');
    expect(e(buy(f, { coins: 9999 }, inv(), S, 'bronze_dagger', 6, ctx))).toBe('outOfStock');
    expect(e(buy(f, { coins: 9999 }, inv(), S, 'steel_dagger', 1, ctx))).toBe('notSold');
    expect(e(buy(f, { coins: 9999 }, inv(), S, 'logs', 1, ctx))).toBe('notSold');
    expect(e(buy(f, { coins: 9999 }, inv(), 'nope', 'logs', 1, ctx))).toBe('notSold');
    expect(e(buy(f, { coins: 9999 }, inv(), S, 'bronze_dagger', 0, ctx))).toBe('invalidQuantity');
    let full = inv();
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      full = (addItem(full, items, 'logs', 1) as { ok: true; value: typeof full }).value;
    }
    expect(e(buy(f, { coins: 9999 }, full, S, 'bronze_dagger', 1, ctx))).toBe('inventoryFull');
  });

  it('sell happy path, restricted to weapons/armour, adds to stock', () => {
    const r = sell(fresh(), { coins: 0 }, inv('iron_mace'), S, 'iron_mace', 1, ctx);
    if (!r.ok) throw new Error(r.error);
    expect(r.value.wallet.coins).toBe(44);
    expect(countItem(r.value.inventory, 'iron_mace')).toBe(0);
    expect(r.value.shopState.stock[S]?.iron_mace).toBe(4);
    expect(r.value.events.map((e) => e.type)).toEqual(['itemSold', 'coinsChanged']);
    const logs = sell(fresh(), { coins: 0 }, inv('logs'), S, 'logs', 1, ctx);
    expect(logs).toEqual({ ok: false, error: 'notBought' });
    const none = sell(fresh(), { coins: 0 }, inv(), S, 'iron_mace', 1, ctx);
    expect(none).toEqual({ ok: false, error: 'notInInventory' });
  });

  it('buyback list: steel gear is bought back and then listed', () => {
    const r = sell(fresh(), { coins: 0 }, inv('steel_sword'), S, 'steel_sword', 1, ctx);
    if (!r.ok) throw new Error(r.error);
    expect(listedItems(fresh(), SHOPS.get(S)!)).not.toContain('steel_sword');
    expect(listedItems(r.value.shopState, SHOPS.get(S)!)).toContain('steel_sword');
  });

  it('restocks toward base and drains player-sold extras', () => {
    const s = buy(fresh(), { coins: 999 }, inv(), S, 'bronze_dagger', 5, ctx);
    if (!s.ok) throw new Error(s.error);
    let st = s.value.shopState;
    for (let i = 0; i < 50; i++) st = tickShops(st, SHOPS);
    expect(st.stock[S]?.bronze_dagger).toBe(1);
    for (let i = 0; i < 400; i++) st = tickShops(st, SHOPS);
    expect(st.stock[S]?.bronze_dagger).toBe(5);
    const sold = sell(fresh(), { coins: 0 }, inv('steel_sword'), S, 'steel_sword', 1, ctx);
    if (!sold.ok) throw new Error(sold.error);
    let t = sold.value.shopState;
    for (let i = 0; i < 50; i++) t = tickShops(t, SHOPS);
    expect(t.stock[S]?.steel_sword).toBeUndefined();
  });

  it('pricing is monotonic: fewer in stock never costs less', () => {
    for (let n = 0; n < 12; n++)
      expect(stockFactor(n, 5)).toBeGreaterThanOrEqual(stockFactor(n + 1, 5));
    expect(stockFactor(5, 5)).toBe(1);
    const p = (n: number) =>
      priceOf({ stock: { [S]: { iron_platebody: n } }, tick: 0 }, S, 'iron_platebody', 'buy', ctx)!;
    for (let n = 1; n < 10; n++) expect(p(n)).toBeGreaterThanOrEqual(p(n + 1));
    expect(p(1)).toBeGreaterThan(p(3));
  });

  it('deserialize junk falls back to defaults', () => {
    const d = fresh();
    for (const junk of [null, 5, 'x', [], {}, { stock: 3 }, { stock: { [S]: 'a' } }]) {
      expect(deserializeShops(junk, SHOPS)).toEqual(d);
    }
    const r = deserializeShops(
      {
        stock: {
          [S]: { bronze_dagger: -1, iron_mace: 1.5, steel_sword: 2, __proto__: 1, 'Bad Id': 3 },
          evil: { x: 1 },
        },
        tick: 'z',
      },
      SHOPS,
    );
    expect(r.stock[S]?.bronze_dagger).toBe(5);
    expect(r.stock[S]?.iron_mace).toBe(3);
    expect(r.stock[S]?.steel_sword).toBe(2);
    expect(r.stock.evil).toBeUndefined();
    expect(r.tick).toBe(0);
  });

  it('village_arms: stocks no steel and every item exists', () => {
    for (const s of SHOPS.get(S)!.stock) {
      expect(items.has(s.itemId)).toBe(true);
      expect(s.itemId.startsWith('steel_')).toBe(false);
    }
  });

  it('hammer is listed and buyable for at least 1 coin', () => {
    expect(listedItems(fresh(), SHOPS.get(S)!)).toContain('hammer');
    const r = buy(fresh(), { coins: 10 }, inv(), S, 'hammer', 1, ctx);
    if (!r.ok) throw new Error(r.error);
    expect(countItem(r.value.inventory, 'hammer')).toBe(1);
    expect(r.value.wallet.coins).toBeLessThanOrEqual(9);
    expect(
      priceOf({ stock: { [S]: { hammer: 99 } }, tick: 0 }, S, 'hammer', 'buy', ctx),
    ).toBeGreaterThanOrEqual(1);
  });

  it('bars are bought back at 40% of value but never sold', () => {
    const r = sell(fresh(), { coins: 0 }, inv('steel_bar', 2), S, 'steel_bar', 1, ctx);
    if (!r.ok) throw new Error(r.error);
    expect(r.value.wallet.coins).toBe(20);
    expect(listedItems(fresh(), SHOPS.get(S)!)).not.toContain('bronze_bar');
    expect(SHOPS.get(S)!.stock.some((x) => x.itemId.endsWith('_bar'))).toBe(false);
  });

  it('old saved stock without hammer loads with hammer at base', () => {
    const r = deserializeShops({ stock: { [S]: { bronze_dagger: 2 } }, tick: 7 }, SHOPS);
    expect(r.stock[S]?.hammer).toBe(5);
    expect(r.stock[S]?.bronze_dagger).toBe(2);
  });
});
