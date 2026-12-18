export const INVENTORY_SIZE = 28;
/** Largest quantity a single stack may hold (2^31 - 1). */
export const MAX_STACK = 2147483647;

export interface ItemStack {
  itemId: string;
  quantity: number;
}

/** Plain JSON: always exactly INVENTORY_SIZE slots. */
export interface InventoryState {
  slots: (ItemStack | null)[];
}

export type AddError = 'inventoryFull' | 'unknownItem' | 'invalidQuantity';
export type RemoveError = 'notEnough';

/** Max distinct item ids the bank holds. */
export const BANK_CAPACITY = 400;
/** Bank tabs: 0 (main) plus one extra tab unlocked by quest points. */
export const BANK_TAB_COUNT = 2;

/** A bank entry. `tab` is omitted for the main tab (0), so existing saves stay valid. */
export interface BankStack extends ItemStack {
  tab?: number;
}

/** Plain JSON. Every item stacks; entries are ordered by first deposit and never hold quantity 0. */
export interface BankState {
  items: BankStack[];
}

/** Returned when a bank tab is not unlocked yet; `text` is the requirement text for the UI. */
export interface BankTabLocked {
  code: 'locked';
  text: string;
}

export type DepositError = 'emptySlot' | 'bankFull' | 'invalidQuantity';
export type WithdrawError = 'notInBank' | 'inventoryFull' | 'invalidQuantity';
