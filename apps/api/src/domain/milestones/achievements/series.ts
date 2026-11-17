import {
  type CalendarDate,
  compareCalendarDates,
  daysBetween,
} from "../../calendar/calendar-date.js";
import { roundTo } from "../../numbers/rounding.js";

export interface DatedAmount {
  readonly date: CalendarDate;
  readonly amount: number;
}

export interface GroupedAmount extends DatedAmount {
  readonly group: string;
}

export interface DatedFlag {
  readonly date: CalendarDate;
  readonly kept: boolean;
}

export interface SeriesPoint {
  readonly date: CalendarDate;
  readonly value: number;
}

export type BestSoFarSeries = readonly SeriesPoint[];

const AMOUNT_NOISE_DECIMALS = 6;

function inDateOrder<Item extends { readonly date: CalendarDate }>(
  items: readonly Item[],
): readonly Item[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (left, right) =>
        compareCalendarDates(left.item.date, right.item.date) ||
        left.index - right.index,
    )
    .map(({ item }) => item);
}

function risingPoints(points: readonly SeriesPoint[]): BestSoFarSeries {
  const rising: SeriesPoint[] = [];
  let best = 0;
  for (const point of points) {
    const value = roundTo(point.value, AMOUNT_NOISE_DECIMALS);
    if (value > best) {
      best = value;
      rising.push({ date: point.date, value });
    }
  }
  return rising;
}

export function runningTotal(events: readonly DatedAmount[]): BestSoFarSeries {
  let total = 0;
  return risingPoints(
    inDateOrder(events).map((event) => {
      total += event.amount;
      return { date: event.date, value: total };
    }),
  );
}

export function countOf(dates: readonly CalendarDate[]): BestSoFarSeries {
  return runningTotal(dates.map((date) => ({ date, amount: 1 })));
}

export function runningBest(events: readonly DatedAmount[]): BestSoFarSeries {
  return risingPoints(
    inDateOrder(events).map((event) => ({
      date: event.date,
      value: event.amount,
    })),
  );
}

export function bestGroupTotal(
  events: readonly GroupedAmount[],
): BestSoFarSeries {
  const totals = new Map<string, number>();
  return risingPoints(
    inDateOrder(events).map((event) => {
      const total = (totals.get(event.group) ?? 0) + event.amount;
      totals.set(event.group, total);
      return { date: event.date, value: total };
    }),
  );
}

export function longestStretchOfDays(
  dates: readonly CalendarDate[],
): BestSoFarSeries {
  let previous: CalendarDate | null = null;
  let length = 0;
  const points: SeriesPoint[] = [];
  for (const { date } of inDateOrder(dates.map((day) => ({ date: day })))) {
    const gap = previous === null ? null : daysBetween(previous, date);
    if (gap === 0) {
      continue;
    }
    length = gap === 1 ? length + 1 : 1;
    previous = date;
    points.push({ date, value: length });
  }
  return risingPoints(points);
}

export function longestSequence(items: readonly DatedFlag[]): BestSoFarSeries {
  let length = 0;
  return risingPoints(
    inDateOrder(items).map((item) => {
      length = item.kept ? length + 1 : 0;
      return { date: item.date, value: length };
    }),
  );
}

export function firstReached(
  series: BestSoFarSeries,
  threshold: number,
): CalendarDate | null {
  return series.find((point) => point.value >= threshold)?.date ?? null;
}

export function bestValue(series: BestSoFarSeries): number {
  return series.at(-1)?.value ?? 0;
}
