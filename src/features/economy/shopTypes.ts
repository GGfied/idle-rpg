import type { Requirement } from '@core/contracts';

export interface ShopStockDef {
  readonly itemId: string;
  /** Stock the shop restocks toward. */
  readonly baseQty: number;
  /** Ticks between +1/-1 restock steps for this item (default DEFAULT_RESTOCK_TICKS). */
  readonly restockTicks?: number;
  /** Listed but not buyable until met (shown with the requirement text). */
  readonly requires?: Requirement;
  /** Readable text shown while locked instead of the raw requirement text (e.g. a quest name for a flag). */
  readonly requiresLabel?: string;
}

export interface ShopDef {
  readonly id: string;
  readonly name: string;
  readonly stock: readonly ShopStockDef[];
  /** General store: buys any item. */
  readonly buysAnything?: boolean;
  /** Otherwise the shop buys only these item ids (its own stock is always bought back). */
  readonly buysOnly?: readonly string[];
  /** Fraction of item value the player pays (1.0 = full value at base stock). */
  readonly sellMultiplier: number;
  /** Fraction of item value the player receives when selling (e.g. 0.4). */
  readonly buyBackMultiplier: number;
  /** Shop-level gate: no buying or selling until met (still listed). */
  readonly requires?: Requirement;
}

export type ShopTable = ReadonlyMap<string, ShopDef>;

/** Save slice `shops`: current stock per shop id, per item id. Stock only. */
export interface ShopsState {
  readonly stock: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Global restock tick counter. */
  readonly tick: number;
}

export type PriceSide = 'buy' | 'sell';
export type BuyError =
  'outOfStock' | 'insufficientFunds' | 'inventoryFull' | 'notSold' | 'invalidQuantity' | 'locked';
export type SellError = 'notBought' | 'notInInventory' | 'invalidQuantity' | 'locked';

export type ItemBought = {
  readonly type: 'itemBought';
  readonly shopId: string;
  readonly itemId: string;
  readonly qty: number;
  readonly cost: number;
};
export type ItemSold = {
  readonly type: 'itemSold';
  readonly shopId: string;
  readonly itemId: string;
  readonly qty: number;
  readonly gain: number;
};
