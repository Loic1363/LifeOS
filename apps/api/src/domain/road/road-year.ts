import type { CalendarMonth } from "./road-periods.js";

export interface RoadYearStats {
  readonly year: number;
  readonly distanceKm: number;
  readonly monthKm: readonly number[];
}

export const MONTHS_PER_YEAR = 12;

const METERS_PER_KILOMETER = 1000;

export interface YearDistanceInput {
  readonly year: number;
  readonly currentMonth: CalendarMonth;
  readonly currentMonthMeters: number;
  readonly stats: readonly RoadYearStats[];
}

export function yearDistanceMeters(input: YearDistanceInput): number {
  const stats = input.stats.find((entry) => entry.year === input.year);
  if (input.year !== input.currentMonth.year) {
    return (stats?.distanceKm ?? 0) * METERS_PER_KILOMETER;
  }
  const earlierMonthsKm = (stats?.monthKm ?? [])
    .slice(0, input.currentMonth.month - 1)
    .reduce((sum, kilometers) => sum + kilometers, 0);
  return earlierMonthsKm * METERS_PER_KILOMETER + input.currentMonthMeters;
}
