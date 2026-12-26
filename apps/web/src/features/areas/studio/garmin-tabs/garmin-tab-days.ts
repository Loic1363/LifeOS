import {
  INSIGHT_AVERAGE_PERIODS,
  type CalendarDateText,
  type GarminDay,
} from "@lifeos/contracts";
import { addDays, isoWeekdayOf } from "../../../../data";
import { MINUS_SIGN } from "../../../../style";
import type { AreaLevel, ValueTone } from "../../../../ui";

export type DayReader = (day: GarminDay) => number | null;

export interface DayReading {
  readonly date: CalendarDateText;
  readonly value: number | null;
}

export interface EarlierAverage {
  readonly value: number;
  readonly days: number;
}

export interface Extreme {
  readonly date: CalendarDateText;
  readonly value: number;
}

export type QuartileBands = readonly [number, number, number];

export const DAYS_OF_A_WEEK = 7;
export const ROLLING_DAYS = 7;

export const readSteps: DayReader = (day) => day.steps;
export const readResting: DayReader = (day) => day.restingHeartRate;
export const readStress: DayReader = (day) => day.averageStress;
export const readHigh: DayReader = (day) => day.bodyBatteryHighest;
export const readLow: DayReader = (day) => day.bodyBatteryLowest;

export function byDateOf(
  days: readonly GarminDay[],
): ReadonlyMap<CalendarDateText, GarminDay> {
  return new Map(days.map((day) => [day.date, day]));
}

export function datesEndingOn(
  last: CalendarDateText,
  length: number,
): readonly CalendarDateText[] {
  return Array.from({ length: Math.max(0, length) }, (_, index) =>
    addDays(last, index + 1 - length),
  );
}

export function readingsOn(
  byDate: ReadonlyMap<CalendarDateText, GarminDay>,
  dates: readonly CalendarDateText[],
  read: DayReader,
): readonly DayReading[] {
  return dates.map((date) => {
    const day = byDate.get(date);
    return { date, value: day === undefined ? null : read(day) };
  });
}

export function presentReadings(
  readings: readonly DayReading[],
): readonly Extreme[] {
  return readings.flatMap(({ date, value }) =>
    value === null ? [] : [{ date, value }],
  );
}

export function meanOf(values: readonly number[]): number | null {
  return values.length === 0
    ? null
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function averageBefore(
  days: readonly GarminDay[],
  date: CalendarDateText,
  read: DayReader,
  count: number = INSIGHT_AVERAGE_PERIODS,
): EarlierAverage | null {
  const values = days
    .filter((day) => day.date < date)
    .sort((left, right) => left.date.localeCompare(right.date))
    .flatMap((day) => {
      const value = read(day);
      return value === null ? [] : [value];
    })
    .slice(-count);
  const value = meanOf(values);
  return value === null ? null : { value, days: values.length };
}

export function latestReading(
  days: readonly GarminDay[],
  through: CalendarDateText,
  read: DayReader,
): Extreme | null {
  let latest: Extreme | null = null;
  for (const day of days) {
    const value = read(day);
    if (
      value !== null &&
      day.date <= through &&
      (latest === null || day.date > latest.date)
    ) {
      latest = { date: day.date, value };
    }
  }
  return latest;
}

export function rollingAverageOn(
  byDate: ReadonlyMap<CalendarDateText, GarminDay>,
  date: CalendarDateText,
  read: DayReader,
  width: number = ROLLING_DAYS,
): number | null {
  return meanOf(
    presentReadings(readingsOn(byDate, datesEndingOn(date, width), read)).map(
      ({ value }) => value,
    ),
  );
}

export function highestOf(readings: readonly DayReading[]): Extreme | null {
  return presentReadings(readings).reduce<Extreme | null>(
    (best, reading) =>
      best === null || reading.value > best.value ? reading : best,
    null,
  );
}

export function lowestOf(readings: readonly DayReading[]): Extreme | null {
  return presentReadings(readings).reduce<Extreme | null>(
    (best, reading) =>
      best === null || reading.value < best.value ? reading : best,
    null,
  );
}

function nearestRank(sorted: readonly number[], share: number): number {
  const index = Math.max(0, Math.ceil(share * sorted.length) - 1);
  return sorted[Math.min(index, sorted.length - 1)] ?? 0;
}

export function quartileBandsOf(
  values: readonly number[],
): QuartileBands | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((left, right) => left - right);
  return [
    nearestRank(sorted, 0.25),
    nearestRank(sorted, 0.5),
    nearestRank(sorted, 0.75),
  ];
}

export function lowerIsBrighterLevel(
  value: number,
  [first, second, third]: QuartileBands,
): AreaLevel {
  return value <= first ? 4 : value <= second ? 3 : value <= third ? 2 : 1;
}

export function higherIsBrighterLevel(
  value: number,
  [second, third, fourth]: QuartileBands,
): AreaLevel {
  return value >= fourth ? 4 : value >= third ? 3 : value >= second ? 2 : 1;
}

export const STRESS_LEVELS = ["rest", "low", "medium", "high"] as const;

export type StressLevel = (typeof STRESS_LEVELS)[number];

export const STRESS_LEVEL_TOPS: Readonly<Record<StressLevel, number>> = {
  rest: 25,
  low: 50,
  medium: 75,
  high: 100,
};

export function stressLevelOf(stress: number): StressLevel {
  return (
    STRESS_LEVELS.find((level) => stress <= STRESS_LEVEL_TOPS[level]) ?? "high"
  );
}

export function mondayOf(date: CalendarDateText): CalendarDateText {
  return addDays(date, 1 - isoWeekdayOf(date));
}

export function mondaysEndingWith(
  date: CalendarDateText,
  count: number,
): readonly CalendarDateText[] {
  const last = mondayOf(date);
  return Array.from({ length: Math.max(0, count) }, (_, index) =>
    addDays(last, (index + 1 - count) * DAYS_OF_A_WEEK),
  );
}

export function weekdayOf(date: CalendarDateText): number {
  return isoWeekdayOf(date);
}

export function isWeekend(date: CalendarDateText): boolean {
  return isoWeekdayOf(date) >= 6;
}

export type Polarity = "higher" | "lower";

export function toneOf(change: number, polarity: Polarity): ValueTone {
  if (change === 0) {
    return "even";
  }
  return change > 0 === (polarity === "higher") ? "better" : "worse";
}

export function signedTextOf(change: number, text: string): string {
  return change > 0 ? `+${text}` : change < 0 ? `${MINUS_SIGN}${text}` : text;
}
