import { addItem, countItem, removeItem } from '@core/inventory';
import type { InventoryState } from '@core/inventory';
import type { RequirementContext } from '@core/contracts';
import type { ItemRegistry } from '@core/items';
import { clamp, err, isValidId, ok } from '@core/utils';
import type { Result } from '@core/utils';
import { add, spend } from './wallet';
import { canTrade, stockLocked } from './shopGates';
import type { CoinsChanged, WalletState } from './types';
import type {
  BuyError,
  ItemBought,
  ItemSold,
  PriceSide,
  SellError,
  ShopDef,
  ShopsState,
  ShopTable,
} from './shopTypes';

const NO_REQ: RequirementContext = {
  skillLevel: () => 0,
  itemCount: () => 0,
  questDone: () => false,
  flag: () => false,
};

export const SHOPS_SAVE_KEY = 'shops';
export const DEFAULT_RESTOCK_TICKS = 50;
export const MAX_SHOP_STOCK = 10_000;
const MAX_EXTRA_ITEMS = 200;
const TICK_WRAP = 2 ** 30;

/**
 * Pricing: unit price = round(value * multiplier * stockFactor).
 * stockFactor = clamp(1 + 0.25 * (base - stock) / base, 0.5, 1.25): 1.0 at base stock, up to +25% when
 * empty, falling as the shop is overstocked (floor 0.5). Items not in the shop's own list use base 1.
 * The unit price at the current stock applies to the whole quantity (flat per transaction).
 * Buy multiplier = sellMultiplier (player pays), sell side = buyBackMultiplier (player receives).
 */
export function stockFactor(stock: number, base: number): number {
  const b = Math.max(1, base);
  return clamp(1 + (0.25 * (b - stock)) / b, 0.5, 1.25);
}

export const defaultShops = (shops: ShopTable): ShopsState => {
  const stock: Record<string, Record<string, number>> = {};
  for (const def of shops.values()) {
    stock[def.id] = Object.fromEntries(def.stock.map((s) => [s.itemId, s.baseQty]));
  }
  return { stock, tick: 0 };
};

const baseOf = (def: ShopDef, itemId: string): number =>
  def.stock.find((s) => s.itemId === itemId)?.baseQty ?? 0;

const stockOf = (state: ShopsState, shopId: string, itemId: string): number =>
  state.stock[shopId]?.[itemId] ?? 0;

/** Unit price, or undefined for an unknown shop/item. */
export function priceOf(
  state: ShopsState,
  shopId: string,
  itemId: string,
  side: PriceSide,
  ctx: ShopCtx,
): number | undefined {
  const def = ctx.shops.get(shopId);
  const item = ctx.items.get(itemId);
  if (!def || !item) return undefined;
  const mult = side === 'buy' ? def.sellMultiplier : def.buyBackMultiplier;
  const have = stockOf(state, shopId, itemId);
  const base = baseOf(def, itemId);
  // Items outside the shop's own stock (buy-back only) pay exactly the buy-back rate until some are held.
  const f = base === 0 && have === 0 ? 1 : stockFactor(have, base);
  return Math.max(1, Math.round(item.value * mult * f));
}

export interface ShopCtx {
  readonly shops: ShopTable;
  readonly items: ItemRegistry;
  /** Requirement view (the app supplies questPoints etc.); missing = nothing met. */
  readonly req?: RequirementContext;
}

/** Whether the shop would buy this item from the player. */
export function buysItem(def: ShopDef, itemId: string): boolean {
  if (def.buysAnything) return true;
  return (def.buysOnly?.includes(itemId) ?? false) || def.stock.some((s) => s.itemId === itemId);
}

/** Item ids the shop lists: its own stock plus anything player-sold that is still in stock. */
export function listedItems(state: ShopsState, def: ShopDef): string[] {
  const ids = new Set(def.stock.map((s) => s.itemId));
  for (const [id, n] of Object.entries(state.stock[def.id] ?? {})) if (n > 0) ids.add(id);
  return [...ids];
}

function withStock(state: ShopsState, shopId: string, itemId: string, qty: number): ShopsState {
  const shop = { ...(state.stock[shopId] ?? {}) };
  if (qty <= 0) delete shop[itemId];
  else shop[itemId] = Math.min(MAX_SHOP_STOCK, qty);
  return { ...state, stock: { ...state.stock, [shopId]: shop } };
}

export interface ShopTrade {
  readonly shopState: ShopsState;
  readonly wallet: WalletState;
  readonly inventory: InventoryState;
  readonly events: (ItemBought | ItemSold | CoinsChanged)[];
}

const reqOf = (ctx: ShopCtx): RequirementContext => ctx.req ?? NO_REQ;
const validQty = (n: number): boolean => Number.isSafeInteger(n) && n >= 1;

export function buy(
  shopState: ShopsState,
  wallet: WalletState,
  inventory: InventoryState,
  shopId: string,
  itemId: string,
  qty: number,
  ctx: ShopCtx,
): Result<ShopTrade, BuyError> {
  const def = ctx.shops.get(shopId);
  if (!def || !ctx.items.has(itemId)) return err('notSold');
  const have = stockOf(shopState, shopId, itemId);
  if (!def.stock.some((s) => s.itemId === itemId) && have === 0) return err('notSold');
  if (!validQty(qty)) return err('invalidQuantity');
  if (!canTrade(def, reqOf(ctx)).met) return err('locked');
  const line = def.stock.find((s) => s.itemId === itemId);
  if (line && stockLocked(line, reqOf(ctx))?.met === false) return err('locked');
  if (have < qty) return err('outOfStock');
  const unit = priceOf(shopState, shopId, itemId, 'buy', ctx) as number;
  const cost = unit * qty;
  const paid = spend(wallet, cost);
  if (!paid.ok)
    return err(paid.error === 'insufficientFunds' ? 'insufficientFunds' : 'invalidQuantity');
  const added = addItem(inventory, ctx.items, itemId, qty);
  if (!added.ok) return err(added.error === 'inventoryFull' ? 'inventoryFull' : 'invalidQuantity');
  return ok({
    shopState: withStock(shopState, shopId, itemId, have - qty),
    wallet: paid.value.state,
    inventory: added.value,
    events: [{ type: 'itemBought', shopId, itemId, qty, cost }, ...paid.value.events],
  });
}

export function sell(
  shopState: ShopsState,
  wallet: WalletState,
  inventory: InventoryState,
  shopId: string,
  itemId: string,
  qty: number,
  ctx: ShopCtx,
): Result<ShopTrade, SellError> {
  const def = ctx.shops.get(shopId);
  if (!def || !ctx.items.has(itemId) || !buysItem(def, itemId)) return err('notBought');
  if (!validQty(qty)) return err('invalidQuantity');
  if (!canTrade(def, reqOf(ctx)).met) return err('locked');
  if (countItem(inventory, itemId) < qty) return err('notInInventory');
  const gain = (priceOf(shopState, shopId, itemId, 'sell', ctx) as number) * qty;
  const removed = removeItem(inventory, itemId, qty);
  if (!removed.ok) return err('notInInventory');
  const paid = add(wallet, gain);
  return ok({
    shopState: withStock(shopState, shopId, itemId, stockOf(shopState, shopId, itemId) + qty),
    wallet: paid.state,
    inventory: removed.value,
    events: [{ type: 'itemSold', shopId, itemId, qty, gain }, ...paid.events],
  });
}

/** One tick: every restockTicks (per item) own stock moves 1 toward base; player-sold extras drain by 1. */
export function tickShops(state: ShopsState, shops: ShopTable): ShopsState {
  const tick = (state.tick + 1) % TICK_WRAP;
  let stock = state.stock;
  for (const def of shops.values()) {
    const cur = state.stock[def.id] ?? {};
    let next: Record<string, number> | undefined;
    const set = (id: string, n: number): void => {
      next ??= { ...cur };
      if (n <= 0) delete next[id];
      else next[id] = n;
    };
    const own = new Map(def.stock.map((s) => [s.itemId, s]));
    for (const s of def.stock) {
      const every = s.restockTicks ?? DEFAULT_RESTOCK_TICKS;
      const n = cur[s.itemId] ?? 0;
      if (tick % every === 0 && n !== s.baseQty) set(s.itemId, n + Math.sign(s.baseQty - n));
    }
    for (const [id, n] of Object.entries(cur)) {
      if (!own.has(id) && tick % DEFAULT_RESTOCK_TICKS === 0) set(id, n - 1);
    }
    if (next) stock = { ...stock, [def.id]: next };
  }
  return { stock, tick };
}

export const serializeShops = (state: ShopsState): ShopsState => ({
  stock: Object.fromEntries(Object.entries(state.stock).map(([k, v]) => [k, { ...v }])),
  tick: state.tick,
});

const isCount = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

/** Untrusted input: unknown shops dropped, bad counts fall back to base, extras capped. */
export function deserializeShops(raw: unknown, shops: ShopTable): ShopsState {
  const base = defaultShops(shops);
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as { stock?: unknown; tick?: unknown };
  const tick = isCount(r.tick) ? r.tick % TICK_WRAP : 0;
  if (typeof r.stock !== 'object' || r.stock === null) return { ...base, tick };
  const saved = r.stock as Record<string, unknown>;
  const stock: Record<string, Record<string, number>> = {};
  for (const def of shops.values()) {
    const mine = { ...base.stock[def.id] } as Record<string, number>;
    const s = Object.prototype.hasOwnProperty.call(saved, def.id) ? saved[def.id] : undefined;
    if (typeof s === 'object' && s !== null) {
      const own = new Set(def.stock.map((x) => x.itemId));
      let extras = 0;
      for (const [id, n] of Object.entries(s)) {
        if (!isCount(n) || !isValidId(id)) continue;
        if (own.has(id)) mine[id] = Math.min(MAX_SHOP_STOCK, n);
        else if (n > 0 && extras < MAX_EXTRA_ITEMS) {
          mine[id] = Math.min(MAX_SHOP_STOCK, n);
          extras++;
        }
      }
    }
    stock[def.id] = mine;
  }
  return { stock, tick };
}
