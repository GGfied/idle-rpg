import { err, ok } from '@core/utils';
import type { Result } from '@core/utils';
import type { CoinsChanged, SpendError, WalletState } from './types';

export const WALLET_SAVE_KEY = 'wallet';
export const MAX_COINS = 2 ** 31 - 1;

export const defaultWallet = (): WalletState => ({ coins: 0 });
export const balance = (state: WalletState): number => state.coins;

const isAmount = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

/** Adds coins (clamped to MAX_COINS). Invalid amounts are ignored. */
export function add(state: WalletState, n: number): { state: WalletState; events: CoinsChanged[] } {
  if (!isAmount(n) || n === 0) return { state, events: [] };
  const coins = Math.min(MAX_COINS, state.coins + n);
  const delta = coins - state.coins;
  if (delta === 0) return { state, events: [] };
  return { state: { coins }, events: [{ type: 'coinsChanged', delta, total: coins }] };
}

export function spend(
  state: WalletState,
  n: number,
): Result<{ state: WalletState; events: CoinsChanged[] }, SpendError> {
  if (!isAmount(n)) return err('invalidAmount');
  if (n > state.coins) return err('insufficientFunds');
  if (n === 0) return ok({ state, events: [] });
  const coins = state.coins - n;
  return ok({ state: { coins }, events: [{ type: 'coinsChanged', delta: -n, total: coins }] });
}

export const serializeWallet = (state: WalletState): WalletState => ({ coins: state.coins });

/** Untrusted input: anything not a non-negative integer becomes 0; clamped to MAX_COINS. */
export function deserializeWallet(raw: unknown): WalletState {
  if (typeof raw !== 'object' || raw === null) return defaultWallet();
  const c = (raw as { coins?: unknown }).coins;
  return isAmount(c) ? { coins: Math.min(MAX_COINS, c) } : defaultWallet();
}
