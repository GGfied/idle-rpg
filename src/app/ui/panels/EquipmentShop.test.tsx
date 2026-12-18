import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { EQUIPMENT_SLOTS } from '@core/equipment';
import type { EquipmentSlot } from '@core/equipment';
import { SLOT_LABELS } from '@app/ui/gearView';
import { EquipmentView } from '@app/ui/components/EquipmentView';
import { ShopView, type ShopViewProps } from '@app/ui/components/ShopView';
import type { ReactElement } from 'react';

const strip = (e: ReactElement): string => renderToStaticMarkup(e).replace(/<!-- -->/g, '');

/** Find every element with an onClick (function components are expanded). */
function clickables(node: unknown, out: { props: Record<string, unknown> }[] = []) {
  if (!node || typeof node !== 'object') return out;
  const el = node as { type?: unknown; props?: Record<string, unknown> };
  if (el.props && typeof el.type === 'function') {
    return clickables((el.type as (p: unknown) => unknown)(el.props), out);
  }
  if (el.props) {
    if (typeof el.props.onClick === 'function' || typeof el.props.onActivate === 'function')
      out.push(el as { props: Record<string, unknown> });
    const kids = el.props.children;
    for (const k of Array.isArray(kids) ? kids.flat(5) : [kids]) clickables(k, out);
  }
  return out;
}

const emptySlots = (): Record<EquipmentSlot, string | null> => ({
  weapon: 'bronze_sword',
  shield: null,
  head: null,
  body: null,
  legs: null,
  hands: null,
  feet: null,
  neck: null,
  ring: null,
  cape: null,
  ammo: 'bronze_arrow',
});

describe('EquipmentView', () => {
  it('shows worn items, bonuses and speed; tapping a worn item removes it', () => {
    const onRemove = vi.fn();
    const el = (
      <EquipmentView
        slots={emptySlots()}
        bonuses={{ attack: 4, defence: 0, meleeStrength: 3 }}
        attackSpeedTicks={5}
        nameOf={(id) => `N:${id}`}
        onRemove={onRemove}
      />
    );
    const h = strip(el);
    expect(h).toContain('N:bronze_sword');
    expect(h).toContain('+4');
    expect(h).toContain('+3');
    expect(h).toContain('Speed: 5 ticks (N:bronze_sword)');
    const worn = clickables(el).find((c) => c.props['aria-label'] === 'N:bronze_sword');
    // ItemSlot is expanded to a button; its onClick forwards the tap.
    (worn?.props.onClick as (e: unknown) => void)({});
    expect(onRemove).toHaveBeenCalledWith('weapon', {});
  });
});

const shop = (p: Partial<ShopViewProps> = {}): ShopViewProps => ({
  name: 'General store',
  coins: 1234,
  stock: [
    {
      itemId: 'iron_sword',
      name: 'Iron sword',
      stock: 3,
      buyPrice: 91,
      requirement: 'Requires Attack 5 (you: 1)',
    },
  ],
  sellable: [{ itemId: 'logs', name: 'Logs', quantity: 4, sellPrice: 2 }],
  onBuy: () => undefined,
  onSell: () => undefined,
  onClose: () => undefined,
  ...p,
});

describe('EquipmentView ammo slot', () => {
  const view = (n: number) =>
    strip(
      <EquipmentView
        slots={emptySlots()}
        ammoCount={n}
        bonuses={{ attack: 0, defence: 0, meleeStrength: 0 }}
        attackSpeedTicks={4}
        nameOf={(id) => `N:${id}`}
        onRemove={() => undefined}
      />,
    );
  it('renders the ammo slot with its stack quantity', () => {
    const h = view(40);
    expect(h).toContain('data-slot="ammo"');
    expect(h).toContain('<span class="slot-qty">40</span>');
  });
  it('removes ammo on tap and labels every slot', () => {
    const onRemove = vi.fn();
    const el = (
      <EquipmentView
        slots={emptySlots()}
        ammoCount={5}
        bonuses={{ attack: 0, defence: 0, meleeStrength: 0 }}
        attackSpeedTicks={4}
        nameOf={(id) => `N:${id}`}
        onRemove={onRemove}
      />
    );
    const a = clickables(el).find((c) =>
      c.props['aria-label']?.toString().includes('bronze_arrow'),
    );
    (a?.props.onClick as (e: unknown) => void)({});
    expect(onRemove).toHaveBeenCalledWith('ammo', {});
    for (const s of EQUIPMENT_SLOTS) expect(SLOT_LABELS[s]).toBeTruthy();
  });
});

describe('ShopView', () => {
  it('lists name, coins, prices, stock and the wear requirement', () => {
    const h = strip(<ShopView {...shop()} />);
    expect(h).toContain('General store');
    expect(h).toContain('Coins: 1,234');
    expect(h).toContain('91 gp');
    expect(h).toContain('Iron sword x3');
    expect(h).toContain('Requires Attack 5 (you: 1)');
    expect(h).toContain('2 gp');
  });
  it('tap buys, tap on the sell side sells, Close closes', () => {
    const onBuy = vi.fn();
    const onSell = vi.fn();
    const onClose = vi.fn();
    const el = <ShopView {...shop({ onBuy, onSell, onClose })} />;
    const all = clickables(el);
    const by = (label: string) => all.find((c) => c.props['aria-label'] === label);
    (by('Iron sword x3')?.props.onClick as (e: unknown) => void)({ type: 'click' });
    expect(onBuy).toHaveBeenCalledWith({ type: 'click' }, 'iron_sword');
    (by('Logs x4')?.props.onClick as (e: unknown) => void)({ type: 'click' });
    expect(onSell).toHaveBeenCalledWith({ type: 'click' }, 'logs');
    (all.find((c) => c.props.className === 'bank-btn')?.props.onClick as () => void)();
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ShopView gates', () => {
  const row = (locked: string | null) => ({
    itemId: 'iron_sword',
    name: 'Iron sword',
    stock: 3,
    buyPrice: 91,
    requirement: null,
    locked,
  });
  it('gated shop shows the banner and ignores buy and sell taps', () => {
    const onBuy = vi.fn();
    const onSell = vi.fn();
    const el = (
      <ShopView
        {...shop({ onBuy, onSell, stock: [row(null)], gate: 'Requires 8 Quest Points (you: 2)' })}
      />
    );
    const h = strip(el);
    expect(h).toContain('Requires 8 Quest Points (you: 2)');
    expect(h).toContain('Iron sword');
    expect(h).toContain('data-locked');
    for (const c of clickables(el))
      if (c.props['aria-label']) (c.props.onClick as (e: unknown) => void)({ type: 'click' });
    expect(onBuy).not.toHaveBeenCalled();
    expect(onSell).not.toHaveBeenCalled();
  });
  it('locked row shows its text and cannot be bought; unlocked row buys', () => {
    const onBuy = vi.fn();
    const locked = (
      <ShopView {...shop({ onBuy, stock: [row('Requires 4 Quest Points (you: 2)')] })} />
    );
    const h = strip(locked);
    expect(h).toContain('Requires 4 Quest Points (you: 2)');
    expect(h).toContain('data-locked');
    (
      clickables(locked).find((c) => c.props['aria-label'] === 'Iron sword x3')?.props.onClick as (
        e: unknown,
      ) => void
    )({ type: 'click' });
    expect(onBuy).not.toHaveBeenCalled();
    const open = <ShopView {...shop({ onBuy, stock: [row(null)] })} />;
    expect(strip(open)).not.toContain('data-locked');
    expect(strip(open)).not.toContain('shop-gate');
    (
      clickables(open).find((c) => c.props['aria-label'] === 'Iron sword x3')?.props.onClick as (
        e: unknown,
      ) => void
    )({ type: 'click' });
    expect(onBuy).toHaveBeenCalledTimes(1);
  });
});
