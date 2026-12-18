import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BankView, type BankViewProps } from './BankView';

const base: BankViewProps = {
  mode: 'full',
  bank: [{ itemId: 'oak_logs', quantity: 3 }],
  slots: [{ itemId: 'logs', quantity: 2 }, null, null],
  capacity: 800,
  nameOf: (id) => `N:${id}`,
  onWithdraw: () => undefined,
  onDepositSlot: () => undefined,
  onDepositAll: () => undefined,
  onClose: () => undefined,
};
const html = (p: Partial<BankViewProps>) =>
  renderToStaticMarkup(<BankView {...base} {...p} />).replace(/<!-- -->/g, '');

describe('BankView', () => {
  it('full mode shows the bank grid, withdraw items and Deposit inventory', () => {
    const h = html({});
    expect(h).toContain('aria-label="Bank"');
    expect(h).toContain('In the bank');
    expect(h).toContain('N:oak_logs x3');
    expect(h).toContain('Deposit inventory');
    expect(h).toContain('1 / 800 slots used');
  });
  it('depositOnly shows a titled inventory with Deposit all, no bank grid or withdraw items', () => {
    const h = html({ mode: 'depositOnly' });
    expect(h).toContain('aria-label="Deposit chest"');
    expect(h).toContain('Deposit all');
    expect(h).toContain('Your inventory');
    expect(h).toContain('N:logs x2');
    expect(h).not.toContain('In the bank');
    expect(h).not.toContain('N:oak_logs');
    expect(h).not.toContain('slots used');
  });
  it('depositOnly with an empty inventory says so and dims Deposit all', () => {
    const h = html({ mode: 'depositOnly', slots: [null, null] });
    expect(h).toContain('Nothing to deposit.');
    expect(h).toContain('aria-disabled="true"');
  });
  const tabs = [
    { label: 'Main', met: true, text: '' },
    { label: 'Tab 2', met: false, text: 'Requires 6 Quest Points (you: 2)' },
  ];
  it('renders tabs and the locked tab text, greyed', () => {
    const h = html({ tabs });
    expect(h).toContain('Main');
    expect(h).toContain('Tab 2');
    expect(h).toContain('Requires 6 Quest Points (you: 2)');
    expect(h).toContain('aria-disabled="true"');
  });
  it('locked tab is not selectable, unlocked is', () => {
    const picked: number[] = [];
    const el = BankView({
      ...base,
      tabs: [tabs[0]!, { ...tabs[1]!, met: true }],
      onSelectTab: (t) => picked.push(t),
    });
    const buttons: { props: { role?: string; onClick: () => void } }[] = [];
    const walk = (n: unknown): void => {
      if (!n || typeof n !== 'object') return;
      const e = n as { props?: { role?: string; children?: unknown; onClick?: () => void } };
      if (e.props?.role === 'tab') buttons.push(e as never);
      const c = e.props?.children;
      (Array.isArray(c) ? c : [c]).forEach(walk);
    };
    walk(el);
    buttons[1]!.props.onClick();
    expect(picked).toEqual([1]);
    const locked = BankView({ ...base, tabs, onSelectTab: (t) => picked.push(t) });
    buttons.length = 0;
    walk(locked);
    buttons[1]!.props.onClick();
    expect(picked).toEqual([1]);
  });
  it('selected tab filters items', () => {
    const bank = [
      { itemId: 'oak_logs', quantity: 3 },
      { itemId: 'ore', quantity: 1, tab: 1 },
    ];
    const main = html({ bank, tabs });
    expect(main).toContain('N:oak_logs');
    expect(main).not.toContain('N:ore');
    const t2 = html({ bank, tabs, selectedTab: 1 });
    expect(t2).toContain('N:ore');
    expect(t2).not.toContain('N:oak_logs');
  });
});
