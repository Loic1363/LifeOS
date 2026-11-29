import {
  type CalendarDate,
  compareCalendarDates,
} from "../../calendar/calendar-date.js";

export const COIN_SOURCE_KINDS = [
  "achievement-tier",
  "mission",
  "mission-bonus",
  "plan-occurrence",
  "plan-period",
] as const;

export type CoinSourceKind = (typeof COIN_SOURCE_KINDS)[number];

export interface CoinSource {
  readonly sourceKind: CoinSourceKind;
  readonly sourceId: string;
}

export interface CoinEntry extends CoinSource {
  readonly date: CalendarDate;
  readonly amount: number;
  readonly label: string;
  readonly fromHistory: boolean;
}

export interface StoredCoinEntry extends CoinEntry {
  readonly id: number;
  readonly shown: boolean;
}

export function balanceOf(
  entries: readonly Pick<CoinEntry, "amount">[],
): number {
  return entries.reduce((total, entry) => total + entry.amount, 0);
}

export function coinsFrom(
  entries: readonly CoinEntry[],
  sourceKind: CoinSourceKind,
): number {
  return balanceOf(entries.filter((entry) => entry.sourceKind === sourceKind));
}

export function sameSource(left: CoinSource, right: CoinSource): boolean {
  return (
    left.sourceKind === right.sourceKind && left.sourceId === right.sourceId
  );
}

export function holdsSource(
  entries: readonly CoinSource[],
  source: CoinSource,
): boolean {
  return entries.some((entry) => sameSource(entry, source));
}

export function entriesToAdd(
  candidates: readonly CoinEntry[],
  stored: readonly CoinSource[],
): readonly CoinEntry[] {
  return candidates.reduce<readonly CoinEntry[]>(
    (kept, candidate) =>
      holdsSource(stored, candidate) || holdsSource(kept, candidate)
        ? kept
        : [...kept, candidate],
    [],
  );
}

export function newestFirst(
  entries: readonly StoredCoinEntry[],
): readonly StoredCoinEntry[] {
  return [...entries].sort(
    (left, right) =>
      compareCalendarDates(right.date, left.date) || right.id - left.id,
  );
}
