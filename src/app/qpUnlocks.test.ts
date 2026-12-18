import { describe, expect, it } from 'vitest';
import { addItem } from '@core/inventory';
import { makeCtx } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import { skillTarget } from '@app/game/skillFacing';
import { createAppStore } from '@app/store';
import type { GameState } from '@app/game/types';

const OUTSIDE = { x: 11, y: 56 };
const INSIDE = { x: 11, y: 58 };

const withQp = (g: GameState, questPoints: number): GameState => ({
  ...g,
  quests: { ...g.quests, questPoints },
});
const at = (g: GameState, p: { x: number; y: number }): GameState => ({
  ...g,
  movement: { ...g.movement, position: p, path: [] },
});
const make = (g: GameState) => createAppStore(g);
const ticks = (s: ReturnType<typeof make>, n: number) => {
  for (let i = 0; i < n; i++) {
    const g = s.getState().game;
    s.getState().setGame(step({ ...g, tick: g.tick + 1 }, makeCtx(g.tick + 1)).state);
  }
};
const last = (s: ReturnType<typeof make>) => s.getState().game.chat.at(-1)?.text ?? '';
const pos = (s: ReturnType<typeof make>) => s.getState().game.movement.position;
const withCoins = (g: GameState, coins: number): GameState => ({ ...g, wallet: { coins } });

describe('Old Grove gate', () => {
  it('blocks the way in below 10 QP and says why on tap', () => {
    const s = make(at(withQp(newGame(CONTENT), 9), OUTSIDE));
    s.getState().walkTo(INSIDE);
    ticks(s, 6);
    expect(pos(s).y).toBeLessThan(57);
    s.getState().interactFacility('old_grove_gate');
    expect(last(s)).toMatch(/can't use that yet.*quest points/i);
    ticks(s, 6);
    expect(pos(s).y).toBeLessThan(57);
  });

  it('lets the player through at 10 QP, and back out', () => {
    const s = make(at(withQp(newGame(CONTENT), 10), OUTSIDE));
    s.getState().interactFacility('old_grove_gate');
    ticks(s, 6);
    expect(pos(s)).toEqual(INSIDE);
    s.getState().interactFacility('old_grove_gate');
    ticks(s, 6);
    expect(pos(s)).toEqual(OUTSIDE);
  });

  it('a plain walk through the open gate works at 10 QP', () => {
    const s = make(at(withQp(newGame(CONTENT), 10), OUTSIDE));
    s.getState().walkTo(INSIDE);
    ticks(s, 6);
    expect(pos(s)).toEqual(INSIDE);
  });
});

describe('cart travel', () => {
  const nearWillowbrook = (qp: number, coins: number) =>
    make(withCoins(at(withQp(newGame(CONTENT), qp), { x: 20, y: 15 }), coins));

  it('charges 20 coins and teleports', () => {
    const s = nearWillowbrook(12, 50);
    s.getState().travelTo('cart_willowbrook', 'cart_quarry');
    expect(s.getState().game.wallet.coins).toBe(30);
    expect(pos(s)).toEqual({ x: 67, y: 41 });
    expect(last(s)).toBe('The cart rattles you to Quarry.');
  });

  it('tapping the stop at 12 QP opens a menu of the other two stops, Old Grove greyed below 10', () => {
    const s = nearWillowbrook(11, 50);
    s.getState().interactFacility('cart_willowbrook');
    expect(last(s)).toMatch(/can't use that yet/i);
    const t = make(withCoins(at(withQp(newGame(CONTENT), 12), { x: 20, y: 15 }), 50));
    t.getState().interactFacility('cart_willowbrook');
    ticks(t, 3);
    const labels = t.getState().menu?.options.map((o) => o.label) ?? [];
    expect(labels).toEqual(['Quarry (20 coins)', 'Old Grove (20 coins)', 'Cancel']);
    expect(t.getState().menu?.options[0]?.locked).toBeUndefined();
  });

  it('is blocked below 12 QP and without coins', () => {
    const low = nearWillowbrook(11, 50);
    low.getState().travelTo('cart_willowbrook', 'cart_quarry');
    expect(pos(low)).toEqual({ x: 20, y: 15 });
    expect(low.getState().game.wallet.coins).toBe(50);
    const broke = nearWillowbrook(12, 19);
    broke.getState().travelTo('cart_willowbrook', 'cart_quarry');
    expect(pos(broke)).toEqual({ x: 20, y: 15 });
    expect(last(broke)).toMatch(/20 coins/);
  });

  it('Old Grove stop is reachable by cart at 12 QP (its own 10 QP rule is covered by facilities)', () => {
    const s = make(withCoins(at(withQp(newGame(CONTENT), 12), { x: 20, y: 15 }), 50));
    s.getState().travelTo('cart_willowbrook', 'cart_old_grove');
    expect(pos(s)).toEqual({ x: 12, y: 58 });
  });
});

describe('bank tabs and cape', () => {
  const bankSetup = (qp: number) => {
    const g = newGame(CONTENT);
    const inv = addItem(g.inventory, CONTENT.items, 'logs', 3);
    if (!inv.ok) throw new Error('full');
    return make(withQp({ ...g, inventory: inv.value }, qp));
  };
  const slotOfLogs = (s: ReturnType<typeof make>) =>
    s.getState().game.inventory.slots.findIndex((x) => x?.itemId === 'logs');

  it('depositToTab is locked below 6 QP and works at 6', () => {
    const locked = bankSetup(5);
    locked.getState().depositToTab(slotOfLogs(locked), 'all', 1);
    expect(locked.getState().game.bank.items).toEqual([]);
    expect(last(locked)).toMatch(/quest points/i);
    const open = bankSetup(6);
    open.getState().depositToTab(slotOfLogs(open), 'all', 1);
    expect(open.getState().game.bank.items[0]).toMatchObject({ itemId: 'logs', tab: 1 });
  });

  it("Wayfarer's cape equips at 18 QP, not 17", () => {
    const base = (qp: number) => {
      const g = newGame(CONTENT);
      const inv = addItem(g.inventory, CONTENT.items, 'wayfarers_cape', 1);
      if (!inv.ok) throw new Error('full');
      return make(withQp({ ...g, inventory: inv.value }, qp));
    };
    const no = base(17);
    no.getState().equipItem('wayfarers_cape');
    expect(no.getState().game.equipment.cape).toBeNull();
    const yes = base(18);
    yes.getState().equipItem('wayfarers_cape');
    expect(yes.getState().game.equipment.cape).toBe('wayfarers_cape');
  });
});

describe('skilling faces its target', () => {
  it('names the tree being chopped, the anvil being used, and nothing when idle', () => {
    const tree = [...CONTENT.trees.values()][0]!;
    const g = newGame(CONTENT);
    expect(skillTarget(g, CONTENT)).toBeNull();
    const chopping = {
      ...g,
      gathering: { ...g.gathering, session: { nodeId: tree.nodeId, defId: tree.defId } },
    } as unknown as GameState;
    expect(skillTarget(chopping, CONTENT)).toEqual({ x: tree.x, y: tree.y });
    const anvil = CONTENT.objects.get('village_anvil')!;
    const smithing = {
      ...g,
      smithing: {
        session: { objectId: 'village_anvil', recipeId: 'x', remaining: null, cooldown: 0 },
      },
    } as unknown as GameState;
    expect(skillTarget(smithing, CONTENT)).toEqual({ x: anvil.x, y: anvil.y });
  });
});
