import type { MouseEvent } from 'react';
import { bankTabItems, type ItemStack } from '@core/inventory';
import { ItemSlot } from '@app/ui/components/ItemSlot';
import { Panel } from '@app/ui/components/Panel';

/** 'full' = bank grid + inventory; 'depositOnly' = deposit chest: inventory and "Deposit all" only. */
export type BankMode = 'full' | 'depositOnly';

export interface BankTabInfo {
  label: string;
  met: boolean;
  /** Lock text, e.g. "Requires 6 Quest Points (you: 2)". */
  text: string;
}

export interface BankViewProps {
  mode: BankMode;
  bank: readonly { itemId: string; quantity: number; tab?: number }[];
  /** Bank tabs (index = tab number). Omit for a single-tab bank. */
  tabs?: readonly BankTabInfo[];
  selectedTab?: number;
  onSelectTab?: (tab: number) => void;
  slots: readonly (ItemStack | null | undefined)[];
  capacity: number;
  nameOf: (id: string) => string;
  onWithdraw: (e: MouseEvent, itemId: string) => void;
  onDepositSlot: (e: MouseEvent, slot: number) => void;
  onDepositAll: () => void;
  onClose: () => void;
}

/** Presentational bank / deposit chest. Pure props in, callbacks out (tested without a store). */
export function BankView(p: BankViewProps) {
  const full = p.mode === 'full';
  const title = full ? 'Bank' : 'Deposit chest';
  const tab = p.selectedTab ?? 0;
  const shown = bankTabItems({ items: [...p.bank] }, tab);
  const carrying = p.slots.some((s) => s);
  return (
    <div className="bank-overlay" role="dialog" aria-label={title} data-mode={p.mode}>
      <Panel title={title}>
        <div className="bank-head">
          {full ? (
            <span className="bank-capacity">
              {p.bank.length} / {p.capacity} slots used
            </span>
          ) : (
            <span className="bank-capacity">Items go straight to your bank.</span>
          )}
          <button
            type="button"
            className="bank-btn"
            aria-disabled={!carrying}
            data-dim={!carrying || undefined}
            onClick={() => carrying && p.onDepositAll()}
          >
            {full ? 'Deposit inventory' : 'Deposit all'}
          </button>
          <button type="button" className="bank-btn" onClick={p.onClose}>
            Close
          </button>
        </div>
        {full ? (
          <>
            {p.tabs && p.tabs.length > 1 ? (
              <div className="bank-tabs" role="tablist" aria-label="Bank tabs">
                {p.tabs.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    className="bank-btn bank-tab"
                    aria-selected={i === tab}
                    aria-disabled={!t.met}
                    data-dim={!t.met || undefined}
                    title={t.met ? undefined : t.text}
                    style={{ minHeight: 44, minWidth: 44 }}
                    onClick={() => t.met && p.onSelectTab?.(i)}
                  >
                    {t.label}
                    {t.met ? null : <small className="bank-tab-lock">{t.text}</small>}
                  </button>
                ))}
              </div>
            ) : null}
            <h3 className="bank-sub">In the bank</h3>
            <div className="slot-grid bank-grid">
              {shown.length === 0 ? (
                <p className="bank-empty">Empty. Deposit something below.</p>
              ) : null}
              {shown.map((stack) => (
                <ItemSlot
                  key={stack.itemId}
                  itemId={stack.itemId}
                  name={p.nameOf(stack.itemId)}
                  quantity={stack.quantity}
                  onActivate={(e) => p.onWithdraw(e, stack.itemId)}
                />
              ))}
            </div>
          </>
        ) : null}
        <h3 className="bank-sub">Your inventory</h3>
        <div className="slot-grid bank-grid">
          {full || carrying ? null : <p className="bank-empty">Nothing to deposit.</p>}
          {p.slots.map((stack, i) => (
            <ItemSlot
              key={i}
              itemId={stack?.itemId}
              name={stack ? p.nameOf(stack.itemId) : undefined}
              quantity={stack?.quantity}
              onActivate={(e) => stack && p.onDepositSlot(e, i)}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}
