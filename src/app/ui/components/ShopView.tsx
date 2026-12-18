import type { MouseEvent } from 'react';
import { formatCoins } from '@app/ui/combatHud';
import { CoinBalanceView } from '@app/ui/components/CoinBalance';
import { ItemSlot } from '@app/ui/components/ItemSlot';
import { Panel } from '@app/ui/components/Panel';

export interface ShopStockRow {
  itemId: string;
  name: string;
  stock: number;
  buyPrice: number;
  /** Unmet wear requirement, shown under the price (the item is still buyable). */
  requirement: string | null;
  /** Unmet shop-stock gate text (quest / quest points); the row stays visible but cannot be bought. */
  locked?: string | null;
}
export interface ShopSellRow {
  itemId: string;
  name: string;
  quantity: number;
  sellPrice: number;
}

export interface ShopViewProps {
  name: string;
  coins: number;
  stock: readonly ShopStockRow[];
  /** Unmet whole-shop gate text; every row is greyed and buying/selling is disabled. */
  gate?: string | null;
  sellable: readonly ShopSellRow[];
  /** Plain tap / click buys or sells one; any other event (right-click, long-press) opens the menu. */
  onBuy: (e: MouseEvent, itemId: string) => void;
  onSell: (e: MouseEvent, itemId: string) => void;
  onClose: () => void;
}

/** Presentational shop: stock to buy, then the player's items the shop buys. */
export function ShopView(p: ShopViewProps) {
  return (
    <div className="bank-overlay shop-overlay" role="dialog" aria-label={p.name}>
      <Panel title={p.name}>
        <div className="bank-head">
          <CoinBalanceView coins={p.coins} />
          <span className="bank-capacity" />
          <button type="button" className="bank-btn" onClick={p.onClose}>
            Close
          </button>
        </div>
        {p.gate ? (
          <p className="shop-gate" role="status">
            {p.gate}
          </p>
        ) : null}
        <h3 className="bank-sub">Buy</h3>
        <div className="shop-grid">
          {p.stock.length === 0 ? <p className="bank-empty">Nothing for sale.</p> : null}
          {p.stock.map((r) => {
            const lock = p.gate ? p.gate : (r.locked ?? null);
            return (
              <div
                key={r.itemId}
                className="shop-cell"
                data-sold-out={r.stock <= 0 || undefined}
                data-locked={lock ? true : undefined}
              >
                <ItemSlot
                  itemId={r.itemId}
                  name={r.name}
                  quantity={r.stock}
                  onActivate={(e) => {
                    if (!lock) p.onBuy(e, r.itemId);
                  }}
                />
                <span className="shop-name">{r.name}</span>
                <span className="shop-price">{formatCoins(r.buyPrice)} gp</span>
                {r.locked && !p.gate ? <span className="shop-locked">{r.locked}</span> : null}
                {r.requirement ? <span className="shop-req">{r.requirement}</span> : null}
              </div>
            );
          })}
        </div>
        <h3 className="bank-sub">Sell</h3>
        <div className="shop-grid">
          {p.sellable.length === 0 ? (
            <p className="bank-empty">Nothing in your bag that this shop buys.</p>
          ) : null}
          {p.sellable.map((r) => (
            <div key={r.itemId} className="shop-cell" data-locked={p.gate ? true : undefined}>
              <ItemSlot
                itemId={r.itemId}
                name={r.name}
                quantity={r.quantity}
                onActivate={(e) => {
                  if (!p.gate) p.onSell(e, r.itemId);
                }}
              />
              <span className="shop-name">{r.name}</span>
              <span className="shop-price">{formatCoins(r.sellPrice)} gp</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
