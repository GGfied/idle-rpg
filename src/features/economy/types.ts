/** Wallet save slice `wallet`: coins are a balance, never an item. */
export interface WalletState {
  readonly coins: number;
}

export type CoinsChanged = {
  readonly type: 'coinsChanged';
  readonly delta: number;
  readonly total: number;
};
export type EconomyEvent = CoinsChanged;
export type SpendError = 'insufficientFunds' | 'invalidAmount';
