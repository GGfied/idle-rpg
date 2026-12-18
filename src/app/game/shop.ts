/** Shop glue: open/close the panel and trade through the economy feature (all rules live there). */
import {
  buy,
  buysItem,
  canTrade,
  listedItems,
  priceOf,
  sell,
  stockLocked,
  SHOPS,
} from '@features/economy';
import type { ShopCtx } from '@features/economy';
import { addChat, addImportantChat } from '@app/game/chat';
import { requirementContext } from '@app/game/requirements';
import type { AppEvent, Content } from '@app/registry';
import type { GameState } from '@app/game/types';

const SHOP_ERRORS: Record<string, string> = {
  outOfStock: 'The shop has run out of that.',
  insufficientFunds: "You don't have enough coins.",
  inventoryFull: "You don't have enough inventory space.",
  notSold: "The shop won't sell that.",
  notBought: "The shop won't buy that.",
  notInInventory: "You don't have that.",
  invalidQuantity: 'You cannot trade that amount.',
};

const ctxOf = (content: Content, game: GameState): ShopCtx => ({
  shops: SHOPS,
  items: content.items,
  req: requirementContext(game, content.items),
});

/** Why a locked trade is refused: the shop's or the item's exact requirement text. */
function lockedText(state: GameState, content: Content, shopId: string, itemId: string): string {
  const def = SHOPS.get(shopId);
  if (!def) return 'You cannot do that.';
  const req = ctxOf(content, state).req!;
  const shop = canTrade(def, req);
  if (!shop.met) return shop.text;
  const line = def.stock.find((l) => l.itemId === itemId);
  const item = line ? stockLocked(line, req) : undefined;
  return item && !item.met ? item.text : 'You cannot do that.';
}
const nameOf = (content: Content, id: string): string =>
  (content.items.get(id)?.name ?? id).toLowerCase();

export const openShop = (state: GameState, shopId: string): GameState =>
  SHOPS.has(shopId) ? { ...state, openShopId: shopId, talk: null } : state;

export const closeShop = (state: GameState): GameState =>
  state.openShopId === null ? state : { ...state, openShopId: null };

function trade(
  state: GameState,
  content: Content,
  shopId: string,
  itemId: string,
  qty: number,
  out: AppEvent[],
  side: 'buy' | 'sell',
): GameState {
  const args = [
    state.shops,
    state.wallet,
    state.inventory,
    shopId,
    itemId,
    qty,
    ctxOf(content, state),
  ] as const;
  const r = side === 'buy' ? buy(...args) : sell(...args);
  if (!r.ok)
    return addImportantChat(
      state,
      r.error === 'locked'
        ? lockedText(state, content, shopId, itemId)
        : (SHOP_ERRORS[r.error] ?? 'You cannot do that.'),
    );
  out.push(...r.value.events);
  const verb = side === 'buy' ? 'buy' : 'sell';
  return addChat(
    {
      ...state,
      shops: r.value.shopState,
      wallet: r.value.wallet,
      inventory: r.value.inventory,
    },
    `You ${verb} ${qty} ${nameOf(content, itemId)}.`,
  );
}

export const buyItem = (
  s: GameState,
  c: Content,
  shopId: string,
  itemId: string,
  qty: number,
  out: AppEvent[],
): GameState => trade(s, c, shopId, itemId, qty, out, 'buy');

export const sellItem = (
  s: GameState,
  c: Content,
  shopId: string,
  itemId: string,
  qty: number,
  out: AppEvent[],
): GameState => trade(s, c, shopId, itemId, qty, out, 'sell');

export interface ShopView {
  name: string;
  items: { itemId: string; stock: number; buyPrice: number }[];
  /** Coins the shop pays per item, or undefined when it won't buy it. */
  sellPrice(itemId: string): number | undefined;
}

export function shopView(game: GameState, content: Content, shopId: string): ShopView | null {
  const def = SHOPS.get(shopId);
  if (!def) return null;
  const ctx = ctxOf(content, game);
  return {
    name: def.name,
    items: listedItems(game.shops, def).map((itemId) => ({
      itemId,
      stock: game.shops.stock[shopId]?.[itemId] ?? 0,
      buyPrice: priceOf(game.shops, shopId, itemId, 'buy', ctx) ?? 0,
    })),
    sellPrice: (itemId) =>
      buysItem(def, itemId) ? priceOf(game.shops, shopId, itemId, 'sell', ctx) : undefined,
  };
}
