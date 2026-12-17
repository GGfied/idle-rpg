import { describe, expect, it } from 'vitest';
import { MAX_COINS, add, balance, defaultWallet, deserializeWallet, spend } from './index';

describe('wallet', () => {
  it('defaults to 0 and adds with event', () => {
    expect(balance(defaultWallet())).toBe(0);
    const r = add({ coins: 5 }, 7);
    expect(r.state.coins).toBe(12);
    expect(r.events).toEqual([{ type: 'coinsChanged', delta: 7, total: 12 }]);
  });
  it('ignores invalid adds', () => {
    for (const n of [-1, 1.5, NaN, Infinity]) expect(add({ coins: 5 }, n).state.coins).toBe(5);
  });
  it('clamps to max', () => {
    const r = add({ coins: MAX_COINS - 2 }, 100);
    expect(r.state.coins).toBe(MAX_COINS);
    expect(r.events[0]?.delta).toBe(2);
    expect(add({ coins: MAX_COINS }, 1).events).toEqual([]);
  });
  it('spends and rejects', () => {
    const r = spend({ coins: 10 }, 4);
    expect(r.ok && r.value.state.coins).toBe(6);
    expect(r.ok && r.value.events[0]).toEqual({ type: 'coinsChanged', delta: -4, total: 6 });
    const bad = spend({ coins: 3 }, 4);
    expect(!bad.ok && bad.error).toBe('insufficientFunds');
    const inv = spend({ coins: 3 }, -1);
    expect(!inv.ok && inv.error).toBe('invalidAmount');
  });
  it('validates untrusted saves', () => {
    expect(deserializeWallet({ coins: 42 }).coins).toBe(42);
    for (const raw of [
      null,
      'x',
      {},
      { coins: -5 },
      { coins: 1.5 },
      { coins: NaN },
      { coins: '9' },
    ])
      expect(deserializeWallet(raw).coins).toBe(0);
    expect(deserializeWallet({ coins: 2 ** 40 }).coins).toBe(MAX_COINS);
  });
});
