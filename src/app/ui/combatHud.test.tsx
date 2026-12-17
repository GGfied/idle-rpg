import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { formatCoins, targetView } from '@app/ui/combatHud';
import { CoinBalanceView } from '@app/ui/components/CoinBalance';
import { TargetBoxView } from '@app/ui/components/TargetBox';
import { itemMenuOptions } from '@app/ui/itemMenu';
import { itemOptions } from '@features/skills/prayer';

const text = (html: string): string => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '');
const defs = new Map([['rat', { name: 'Rat', combatLevel: 3, profile: { maxHp: 8 } }]]);

describe('coin balance', () => {
  it('formats with thousands separators', () => {
    expect(formatCoins(1234567)).toBe('1,234,567');
    expect(formatCoins(-5)).toBe('0');
  });
  it('renders "Coins: 1,234"', () => {
    expect(text(renderToStaticMarkup(<CoinBalanceView coins={1234} />))).toContain('Coins: 1,234');
  });
});

describe('target box', () => {
  it('shows name, level and hp for a live target', () => {
    const v = targetView('a', { a: { defId: 'rat', hp: 5 } }, defs)!;
    const out = text(renderToStaticMarkup(<TargetBoxView view={v} />));
    expect(out).toContain('Rat');
    expect(out).toContain('level 3');
    expect(out).toContain('5 / 8');
  });
  it('is hidden when cleared, dead or unknown', () => {
    expect(targetView(null, { a: { defId: 'rat', hp: 5 } }, defs)).toBeNull();
    expect(targetView('a', { a: { defId: 'rat', hp: 0 } }, defs)).toBeNull();
    expect(targetView('b', {}, defs)).toBeNull();
  });
});

describe('bones menu', () => {
  it('lists Bury first and calls buryItem', () => {
    const buryItem = vi.fn();
    const opts = itemMenuOptions(
      {
        drop: vi.fn(),
        examine: vi.fn(),
        extra: itemOptions('bones').map((label) => ({
          label,
          onSelect: () => buryItem('bones'),
        })),
      },
      false,
    );
    expect(opts[0]!.label).toBe('Bury');
    opts[0]!.onSelect();
    expect(buryItem).toHaveBeenCalledWith('bones');
  });
});
