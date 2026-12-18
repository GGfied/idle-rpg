import { describe, expect, it } from 'vitest';
import { COMBAT_GEAR_ITEMS } from '@core/equipment';
import { addItem, createInventory } from '@core/inventory';
import { createItemRegistry, defineItems } from '@core/items';
import type { RequirementContext } from '@core/contracts';
import {
  FLAG_UNLOCKS,
  QP_UNLOCKS,
  SHOPS,
  buy,
  canTrade,
  defaultShops,
  priceOf,
  sell,
  stockLocked,
} from './index';
import type { ShopCtx } from './index';

const items = createItemRegistry([
  ...COMBAT_GEAR_ITEMS,
  ...defineItems([
    { id: 'steel_pickaxe', name: 'Steel pickaxe', examine: 'x', value: 150, stackable: false },
    { id: 'trout', name: 'Trout', examine: 'x', value: 35, stackable: false },
  ]),
]);
const qp = (n: number): RequirementContext => ({
  skillLevel: () => 0,
  itemCount: () => 0,
  questDone: () => false,
  flag: () => false,
  questPoints: () => n,
});
const ctxAt = (n: number): ShopCtx => ({ shops: SHOPS, items, req: qp(n) });
const arms = SHOPS.get('village_arms')!;
const guild = SHOPS.get('guild_supplies')!;
const fresh = () => defaultShops(SHOPS);
const inv = createInventory();

describe('quest point gates', () => {
  it('arms iron tier is locked below 4 QP with text, buyable at 4', () => {
    const line = arms.stock.find((s) => s.itemId === 'iron_mace')!;
    expect(stockLocked(line, qp(2))).toMatchObject({
      met: false,
      text: 'Requires 4 Quest Points (you: 2)',
    });
    const r = buy(fresh(), { coins: 999 }, inv, 'village_arms', 'iron_mace', 1, ctxAt(3));
    expect(r.ok ? 'ok' : r.error).toBe('locked');
    expect(buy(fresh(), { coins: 999 }, inv, 'village_arms', 'iron_mace', 1, ctxAt(4)).ok).toBe(
      true,
    );
    expect(buy(fresh(), { coins: 999 }, inv, 'village_arms', 'bronze_dagger', 1, ctxAt(0)).ok).toBe(
      true,
    );
  });

  it('guild shop is untradeable below 8 QP, tradeable at 8', () => {
    expect(canTrade(guild, qp(7))).toMatchObject({
      met: false,
      text: 'Requires 8 Quest Points (you: 7)',
    });
    expect(canTrade(arms, qp(0)).met).toBe(true);
    const lo = buy(fresh(), { coins: 9999 }, inv, 'guild_supplies', 'steel_sword', 1, ctxAt(7));
    expect(lo.ok ? 'ok' : lo.error).toBe('locked');
    expect(
      buy(fresh(), { coins: 9999 }, inv, 'guild_supplies', 'steel_sword', 1, ctxAt(8)).ok,
    ).toBe(true);
    const held = addItem(inv, items, 'steel_sword', 1);
    if (!held.ok) throw new Error('inv');
    const s = sell(fresh(), { coins: 0 }, held.value, 'guild_supplies', 'steel_sword', 1, ctxAt(0));
    expect(s.ok ? 'ok' : s.error).toBe('locked');
  });

  it('missing requirement context counts as 0 QP', () => {
    const r = buy(fresh(), { coins: 999 }, inv, 'guild_supplies', 'steel_sword', 1, {
      shops: SHOPS,
      items,
    });
    expect(r.ok ? 'ok' : r.error).toBe('locked');
  });

  it('prices come from item base values', () => {
    const c = ctxAt(8);
    const v = (id: string) => items.get(id)!.value;
    expect(priceOf(fresh(), 'guild_supplies', 'steel_pickaxe', 'buy', c)).toBe(v('steel_pickaxe'));
    expect(priceOf(fresh(), 'guild_supplies', 'trout', 'buy', c)).toBe(v('trout'));
    expect(priceOf(fresh(), 'village_arms', 'iron_mace', 'buy', c)).toBe(v('iron_mace'));
  });

  it('QP_UNLOCKS is exported and matches the gates', () => {
    expect(QP_UNLOCKS.map((u) => u.needQp)).toEqual([4, 6, 8, 10, 12, 18]);
    expect(QP_UNLOCKS.map((u) => u.unlockId)).toEqual([
      'arms_iron_tier',
      'bank_tab_2',
      'guild_supplies',
      'old_grove',
      'cart_travel',
      'wayfarers_cape',
    ]);
  });
});

describe('veteran stock flag gate', () => {
  const withFlag = (on: boolean): ShopCtx => ({
    shops: SHOPS,
    items,
    req: { ...qp(0), flag: (f) => on && f === 'story_goblins_routed' },
  });
  const line = arms.stock.find((s) => s.itemId === 'trout')!;
  it('is locked with readable text without the flag', () => {
    expect(stockLocked(line, withFlag(false).req!)).toMatchObject({
      met: false,
      text: 'Requires completing Raiders at the Farm',
    });
    const r = buy(fresh(), { coins: 999 }, inv, 'village_arms', 'trout', 1, withFlag(false));
    expect(r.ok ? 'ok' : r.error).toBe('locked');
  });
  it('is buyable with the flag and exported for the tracker', () => {
    expect(stockLocked(line, withFlag(true).req!)?.met).toBe(true);
    expect(buy(fresh(), { coins: 999 }, inv, 'village_arms', 'trout', 1, withFlag(true)).ok).toBe(
      true,
    );
    expect(FLAG_UNLOCKS[0]).toMatchObject({
      unlockId: 'shop_veteran_stock',
      flag: 'story_goblins_routed',
    });
  });
});
