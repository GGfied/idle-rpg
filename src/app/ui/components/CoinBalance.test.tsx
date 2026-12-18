import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Panel } from './Panel';
import { CoinBalanceView, coinGain } from './CoinBalance';
import { GoalsCardRow } from '@app/ui/panels/SettingsPanel';
import { goalsMinimized, goalsShown } from '@app/ui/goalsPrefs';
import goalsCardSrc from '@app/ui/panels/GoalsCard.tsx?raw';
import inventorySrc from '@app/ui/panels/InventoryPanel.tsx?raw';

const html = (n: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(n).replace(/<!-- -->/g, '');

describe('coin balance in the inventory header', () => {
  it('Panel aside renders the balance beside the title', () => {
    const h = html(
      <Panel title="Inventory" aside={<CoinBalanceView coins={1234} />}>
        x
      </Panel>,
    );
    expect(h).toContain('panel-head');
    expect(h).toContain('Coins: 1,234');
  });
  it('InventoryPanel passes the connected balance as aside', () => {
    expect(inventorySrc).toContain('aside={<CoinBalance />}');
  });
  it('shows +N only on a gain', () => {
    expect(coinGain(10, 20)).toBe(10);
    expect(coinGain(20, 10)).toBe(0);
    expect(html(<CoinBalanceView coins={20} gain={10} />)).toContain('+10');
    expect(html(<CoinBalanceView coins={20} gain={0} />)).not.toContain('+');
  });
});

describe('goals card prefs', () => {
  it('defaults: shown, not minimized', () => {
    expect(goalsShown({})).toBe(true);
    expect(goalsShown({ goalsCard: false })).toBe(false);
    expect(goalsMinimized({})).toBe(false);
    expect(goalsMinimized({ goalsMinimized: true })).toBe(true);
  });
  it('Settings row is positively named and reflects the value', () => {
    const on = html(<GoalsCardRow on onChange={() => {}} />);
    expect(on).toContain('Goals card');
    expect(on).toContain('Goals card shown');
    expect(html(<GoalsCardRow on={false} onChange={() => {}} />)).toContain('Goals card hidden');
  });
  it('minimize and restore persist through the hud prefs', () => {
    expect(goalsCardSrc).toContain('goalsMinimized: true');
    expect(goalsCardSrc).toContain('goalsMinimized: false');
  });
});
