import { useState } from 'react';
import { BANK_CAPACITY, BANK_TAB_COUNT, bankTabStatus } from '@core/inventory';
import { requirementContext } from '@app/game/requirements';
import { CONTENT } from '@app/registry';
import { useApp, useRuntime } from '@app/ui/context';
import { BankView, type BankTabInfo, type BankMode } from '@app/ui/panels/BankView';

const nameOf = (id: string): string => CONTENT.items.get(id)?.name ?? id;

/**
 * Bank (default) or deposit chest. The mode comes from `game.bankMode` ('full' | 'depositOnly');
 * the optional `mode` prop overrides it.
 */
export function BankPanel({ mode }: { mode?: BankMode }) {
  const open = useApp((s) => s.game.bankOpen);
  const stateMode = useApp((s) => s.game.bankMode);
  const bank = useApp((s) => s.game.bank.items);
  const slots = useApp((s) => s.game.inventory.slots);
  const { audio } = useRuntime();
  const openMenu = useApp((s) => s.openMenu);
  const withdraw = useApp((s) => s.bankWithdraw);
  const deposit = useApp((s) => s.bankDeposit);
  const depositAll = useApp((s) => s.bankDepositAll);
  const close = useApp((s) => s.closeBank);
  const game = useApp((s) => s.game);
  const [tab, setTab] = useState(0);
  // TODO(integrator): store action `depositToTab(slot: number, qty: number | 'all', tab: number): void`
  // (core depositToTab with requirementContext; post the lock text to chat on failure).
  const depositToTab = useApp(
    (s) =>
      (s as unknown as { depositToTab?: (a: number, b: number | 'all', c: number) => void })
        .depositToTab,
  );
  if (!open) return null;
  const ctx = requirementContext(game, CONTENT.items);
  const tabs: BankTabInfo[] = Array.from({ length: BANK_TAB_COUNT }, (_, i) => ({
    label: i === 0 ? 'Main' : `Tab ${i + 1}`,
    ...bankTabStatus(i, ctx),
  }));
  const put = (slot: number, q: number | 'all') =>
    tab > 0 && depositToTab ? depositToTab(slot, q, tab) : deposit(slot, q);
  return (
    <BankView
      mode={mode ?? stateMode ?? 'full'}
      bank={bank}
      tabs={tabs}
      selectedTab={tab}
      onSelectTab={setTab}
      slots={slots}
      capacity={BANK_CAPACITY}
      nameOf={nameOf}
      onWithdraw={(e, itemId) =>
        openMenu({
          x: e.clientX,
          y: e.clientY,
          title: nameOf(itemId),
          options: [
            { label: 'Withdraw 1', onSelect: () => withdraw(itemId, 1) },
            { label: 'Withdraw all', onSelect: () => withdraw(itemId, 'all') },
            { label: 'Cancel', onSelect: () => undefined },
          ],
        })
      }
      onDepositSlot={(e, i) => {
        const stack = slots[i];
        if (!stack) return;
        openMenu({
          x: e.clientX,
          y: e.clientY,
          title: nameOf(stack.itemId),
          options: [
            { label: 'Deposit 1', onSelect: () => put(i, 1) },
            { label: 'Deposit all', onSelect: () => put(i, 'all') },
            { label: 'Cancel', onSelect: () => undefined },
          ],
        });
      }}
      onDepositAll={() => {
        audio.play('uiClick');
        depositAll();
      }}
      onClose={() => {
        audio.play('uiClick');
        close();
      }}
    />
  );
}
