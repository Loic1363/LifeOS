import { roundTo } from "../numbers/rounding.js";
import type { DailyValues } from "./daily-values.js";
import {
  type Vector,
  independentDirections,
  residualsOf,
} from "./rank-correlation.js";
import { type StatisticsPeriod, weekdayAt } from "./statistics-period.js";
import { ADJUSTMENT_MINIMUM_DAYS } from "./statistics-thresholds.js";

const MONDAY = 1;
const SUNDAY = 7;
const WEEKDAYS_AFTER_MONDAY = Array.from(
  { length: SUNDAY - MONDAY },
  (_, index) => MONDAY + 1 + index,
);
const KEPT_DECIMALS = 9;

export interface AdjustedValues {
  readonly values: DailyValues;
  readonly days: number;
  readonly freedom: number;
}

export function timePatterns(
  period: StatisticsPeriod,
  positions: readonly number[],
): readonly Vector[] {
  const weekdays = positions.map((position) => weekdayAt(period, position));
  return independentDirections([
    positions.map(() => 1),
    positions,
    ...WEEKDAYS_AFTER_MONDAY.map((weekday) =>
      weekdays.map((each) => (each === weekday ? 1 : 0)),
    ),
  ]);
}

export function withoutTimePatterns(
  period: StatisticsPeriod,
  values: DailyValues,
): AdjustedValues | null {
  const days = values.flatMap((value, position) =>
    value === null ? [] : [{ position, value }],
  );
  if (days.length < ADJUSTMENT_MINIMUM_DAYS) {
    return null;
  }
  const positions = days.map(({ position }) => position);
  const patterns = timePatterns(period, positions);
  const rest = residualsOf(
    days.map(({ value }) => value),
    patterns,
  );
  const adjusted = Array.from<number | null>({ length: values.length }).fill(
    null,
  );
  positions.forEach((position, index) => {
    adjusted[position] = roundTo(rest[index] ?? 0, KEPT_DECIMALS);
  });
  return {
    values: adjusted,
    days: days.length,
    freedom: days.length - patterns.length,
  };
}
