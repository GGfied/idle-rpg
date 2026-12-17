export {
  MAX_COINS,
  WALLET_SAVE_KEY,
  add,
  balance,
  defaultWallet,
  deserializeWallet,
  serializeWallet,
  spend,
} from './wallet';
export type { CoinsChanged, EconomyEvent, SpendError, WalletState } from './types';
