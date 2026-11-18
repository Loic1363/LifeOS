import type { CoinEntry, CoinsResponse } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatCoins,
  formatDayMonthYear,
  formatWholeNumber,
} from "../../style";

export const COMING_SOON_TITLE = "Coming soon";
export const COMING_SOON_TEXT =
  "Items for the character will be sold here. Nothing can be bought yet.";
export const NO_ENTRY_TEXT = "No coin earned yet";
export const BALANCE_COIN_SCALE = 2;

export interface CoinEntryRow {
  readonly id: number;
  readonly date: string;
  readonly label: string;
  readonly amount: string;
}

export function shopBalance(coins: CoinsResponse): string {
  return formatCoins(coins.balance);
}

export function signedAmount(amount: number): string {
  return amount < 0
    ? `−${formatWholeNumber(-amount)}`
    : `+${formatWholeNumber(amount)}`;
}

export function coinEntryRow(entry: CoinEntry): CoinEntryRow {
  return {
    id: entry.id,
    date: formatDayMonthYear(toLocalDate(entry.date)),
    label: entry.label,
    amount: signedAmount(entry.amount),
  };
}

export function historyNote(coins: CoinsResponse): string {
  const count = coins.entries.length;
  return `${formatWholeNumber(count)} ${count === 1 ? "entry" : "entries"}`;
}
