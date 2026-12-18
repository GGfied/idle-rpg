import { useState } from 'react';
import { ItemSlot } from '@app/ui/components/ItemSlot';
import { Panel } from '@app/ui/components/Panel';
import { QUANTITY_CHOICES, smithingSections } from '@app/ui/smithingRows';
import type { SmithingRecipeView } from '@app/game/smithing';

export interface SmithingViewProps {
  group: 'furnace' | 'anvil';
  recipes: readonly SmithingRecipeView[];
  nameOf: (itemId: string) => string;
  onSmith: (recipeId: string, quantity: number | null) => void;
  /** Tapped a recipe that can't be made: tell the player why. */
  onBlocked: (text: string) => void;
  onClose: () => void;
}

/** Remembers the last quantity choice (component state) around the presentational body. */
export function SmithingView(p: SmithingViewProps) {
  const [qty, setQty] = useState<number | null>(1);
  return <SmithingBody {...p} qty={qty} onQty={setQty} />;
}

export interface SmithingBodyProps extends SmithingViewProps {
  qty: number | null;
  onQty: (q: number | null) => void;
}

/** Presentational smelt/smith picker: recipes by tier, a quantity selector, Close. */
export function SmithingBody(p: SmithingBodyProps) {
  const { qty } = p;
  const title = p.group === 'furnace' ? 'Smelt' : 'Smith';
  return (
    <div className="bank-overlay shop-overlay smith-overlay" role="dialog" aria-label={title}>
      <Panel title={title}>
        <div className="bank-head">
          <div className="smith-qty" role="group" aria-label="Quantity">
            {QUANTITY_CHOICES.map((c) => (
              <button
                key={c.label}
                type="button"
                className="bank-btn smith-qty-btn"
                aria-pressed={qty === c.value}
                onClick={() => p.onQty(c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <span className="bank-capacity" />
          <button type="button" className="bank-btn" onClick={p.onClose}>
            Close
          </button>
        </div>
        {smithingSections(p.recipes, p.group).map((sec) => (
          <section key={sec.heading ?? 'all'}>
            {sec.heading ? <h3 className="bank-sub">{sec.heading}</h3> : null}
            <div className="smith-grid">
              {sec.recipes.map((r) => {
                const reason = r.reasons.join(', ');
                const label = `${r.name}, level ${r.level}`;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="smith-cell"
                    aria-label={label}
                    aria-disabled={!r.canMake || undefined}
                    data-locked={!r.canMake || undefined}
                    onClick={() => (r.canMake ? p.onSmith(r.id, qty) : p.onBlocked(reason))}
                  >
                    <ItemSlot
                      itemId={r.outputItemId}
                      name={p.nameOf(r.outputItemId)}
                      quantity={r.outputQuantity}
                    />
                    <span className="smith-text">
                      <span className="shop-name">{r.name}</span>
                      <span className="smith-level">Level {r.level}</span>
                      <span className="smith-inputs">
                        {r.inputs.map((i) => (
                          <span key={i.itemId} className="smith-input">
                            {i.quantity}× {p.nameOf(i.itemId)}
                          </span>
                        ))}
                      </span>
                      {!r.canMake && reason ? <span className="shop-req">{reason}</span> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </Panel>
    </div>
  );
}
