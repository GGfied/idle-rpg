import { useMemo } from 'react';
import { SHOPS, canTrade, stockLocked } from '@features/economy';
import { CONTENT } from '@app/registry';
import { shopView } from '@app/game/shop';
import { requirementContext } from '@app/game/requirements';
import { useApp, useRuntime } from '@app/ui/context';
import { ShopView } from '@app/ui/components/ShopView';
import { gearLockText } from '@app/ui/gearView';
import { sellRows, stockRows } from '@app/ui/shopRows';

const nameOf = (id: string): string => CONTENT.items.get(id)?.name ?? id;

/** Mounted only while `game.openShopId` is set. */
export function ShopPanel() {
  const shopId = useApp((s) => s.game.openShopId);
  return shopId ? <OpenShop shopId={shopId} /> : null;
}

function OpenShop({ shopId }: { shopId: string }) {
  const { audio, store } = useRuntime();
  const shops = useApp((s) => s.game.shops);
  const coins = useApp((s) => s.game.wallet.coins);
  const slots = useApp((s) => s.game.inventory.slots);
  const progression = useApp((s) => s.game.progression);
  const openMenu = useApp((s) => s.openMenu);
  const buy = useApp((s) => s.buyItem);
  const sell = useApp((s) => s.sellItem);
  const close = useApp((s) => s.closeShop);
  const say = useApp((s) => s.say);
  const view = useMemo(() => {
    const g = store.getState().game;
    const shop = shopView(g, CONTENT, shopId);
    if (!shop) return null;
    const ctx = requirementContext(g, CONTENT.items);
    const def = SHOPS.get(shopId);
    const gate = def ? canTrade(def, ctx) : undefined;
    const lineLock = (id: string): string | null => {
      const line = def?.stock.find((l) => l.itemId === id);
      const r = line ? stockLocked(line, ctx) : undefined;
      return r && !r.met ? r.text : null;
    };
    return {
      name: shop.name,
      gate: gate && !gate.met ? gate.text : null,
      stock: stockRows(shop, nameOf, (id) => gearLockText(id, ctx), lineLock),
      sellable: sellRows(shop, slots, nameOf),
    };
    // shops/progression/slots/coins drive recomputation; the store read is the same snapshot.
  }, [store, shopId, shops, slots, progression, coins]);
  if (!view) return null;
  const examine = (id: string): void => say(CONTENT.items.get(id)?.examine ?? nameOf(id));
  return (
    <ShopView
      name={view.name}
      coins={coins}
      stock={view.stock}
      gate={view.gate}
      sellable={view.sellable}
      onBuy={(e, id) => {
        if (e.type === 'click') return buy(shopId, id, 1);
        openMenu({
          x: e.clientX,
          y: e.clientY,
          title: nameOf(id),
          options: [
            { label: 'Buy 1', onSelect: () => buy(shopId, id, 1) },
            { label: 'Buy 5', onSelect: () => buy(shopId, id, 5) },
            { label: 'Buy 10', onSelect: () => buy(shopId, id, 10) },
            { label: 'Examine', onSelect: () => examine(id) },
            { label: 'Cancel', onSelect: () => undefined },
          ],
        });
      }}
      onSell={(e, id) => {
        const have = view.sellable.find((r) => r.itemId === id)?.quantity ?? 0;
        if (e.type === 'click') return sell(shopId, id, 1);
        openMenu({
          x: e.clientX,
          y: e.clientY,
          title: nameOf(id),
          options: [
            { label: 'Sell 1', onSelect: () => sell(shopId, id, 1) },
            { label: 'Sell 5', onSelect: () => sell(shopId, id, 5) },
            { label: 'Sell All', onSelect: () => sell(shopId, id, have) },
            { label: 'Cancel', onSelect: () => undefined },
          ],
        });
      }}
      onClose={() => {
        audio.play('uiClick');
        close();
      }}
    />
  );
}
