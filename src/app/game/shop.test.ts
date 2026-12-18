import { describe, expect, it } from 'vitest';
import { countItem } from '@core/inventory';
import { scriptedRng } from '@test-utils/index';
import { currentView } from '@features/story';
import { add } from '@features/economy';
import { CONTENT } from '@app/registry';
import { createAppStore } from '@app/store';
import { advanceTalk, startTalk } from '@app/game/dialogue';
import { newGame } from '@app/game/newGame';
import { shopView } from '@app/game/shop';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const withCoins = (g: GameState, n: number): GameState => ({
  ...g,
  wallet: add(g.wallet, n).state,
});
const run = (state: GameState, ticks: number): GameState => {
  const rng = scriptedRng([0]);
  let s = state;
  for (let t = 1; t <= ticks; t++) s = step(s, { tick: t, rng }).state;
  return s;
};
const SHOP = 'village_arms';
const stockOf = (g: GameState): number => g.shops.stock[SHOP]!.bronze_sword!;
const lastChat = (g: GameState): string => g.chat[g.chat.length - 1]?.text ?? '';

describe('shop wiring', () => {
  it('Trade on the arms trader walks over and opens village_arms', () => {
    const store = createAppStore(newGame(CONTENT));
    store.getState().interactNpc('arms_trader_1', 'trade');
    const s = run(store.getState().game, 40);
    expect(s.openShopId).toBe(SHOP);
  });

  it("dialogue 'Let's trade.' opens the shop", () => {
    let s = startTalk(
      newGame(CONTENT),
      'arms_trader_1',
      'arms_trader_greeting',
      undefined,
      CONTENT.items,
    );
    for (let i = 0; i < 6 && !currentView(s.talk!.dialogue)?.choices?.length; i++)
      s = advanceTalk(s, CONTENT);
    expect(currentView(s.talk!.dialogue)?.choices?.[0]?.text).toBe("Let's trade.");
    s = advanceTalk(s, CONTENT, 0);
    expect(s.openShopId).toBe(SHOP);
  });

  it('buys and sells back, with chat errors when it cannot', () => {
    const store = createAppStore(withCoins(newGame(CONTENT), 1000));
    const before = store.getState().game;
    store.getState().openShop(SHOP);
    store.getState().buyItem(SHOP, 'bronze_sword', 1);
    const bought = store.getState().game;
    expect(countItem(bought.inventory, 'bronze_sword')).toBe(1);
    expect(bought.wallet.coins).toBeLessThan(before.wallet.coins);
    expect(stockOf(bought)).toBe(stockOf(before) - 1);
    store.getState().sellItem(SHOP, 'bronze_sword', 1);
    const sold = store.getState().game;
    expect(countItem(sold.inventory, 'bronze_sword')).toBe(0);
    expect(sold.wallet.coins).toBeGreaterThan(bought.wallet.coins);
    expect(shopView(sold, CONTENT, SHOP)!.sellPrice('bronze_sword')).toBeGreaterThan(0);
  });

  it('not enough coins changes nothing but chat', () => {
    const store = createAppStore(newGame(CONTENT));
    const before = store.getState().game;
    store.getState().buyItem(SHOP, 'bronze_sword', 1);
    const after = store.getState().game;
    expect(lastChat(after)).toBe("You don't have enough coins.");
    expect(after.inventory).toBe(before.inventory);
    expect(after.wallet).toBe(before.wallet);
    expect(after.shops).toBe(before.shops);
  });

  it('walking away closes the shop', () => {
    const store = createAppStore(newGame(CONTENT));
    store.getState().openShop(SHOP);
    expect(store.getState().game.openShopId).toBe(SHOP);
    store.getState().walkTo({ x: 5, y: 5 });
    expect(store.getState().game.openShopId).toBeNull();
  });
});
