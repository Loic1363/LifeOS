import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import type { NightSpan, NightStage, StageName } from "../../../../ui";
import { averageOf } from "../../garmin-view";
import { nightSpanOf, STAGES, stageSecondsOf } from "../sleep-figures";

export const MINUTES_PER_HOUR = 60;
export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
const MINUTES_PER_DAY = 1440;
const NOON = 12 * MINUTES_PER_HOUR;
const LEAST_NIGHTS_FOR_A_RECORD = 3;

export const asleepSecondsOf = (day: GarminDay): number | null =>
  day.sleep?.totalSeconds ?? null;

export const scoreOfNight = (day: GarminDay): number | null =>
  day.sleep?.score ?? null;

export function stageOfNight(
  stage: StageName,
): (day: GarminDay) => number | null {
  return (day) =>
    day.sleep === null ? null : stageSecondsOf(day.sleep, stage);
}

export const bedMinuteOf = (day: GarminDay): number | null =>
  nightSpanOf(day)?.from ?? null;

export const wakeMinuteOf = (day: GarminDay): number | null =>
  nightSpanOf(day)?.to ?? null;

export function stagesOfNight(
  day: GarminDay | undefined,
): readonly NightStage[] {
  const night = day?.sleep ?? null;
  if (night === null) {
    return [];
  }
  return STAGES.flatMap((stage) => {
    const seconds = stageSecondsOf(night, stage);
    return seconds === null ? [] : [{ stage, seconds }];
  });
}

export function inBedSecondsOf(day: GarminDay): number {
  return stagesOfNight(day).reduce((sum, { seconds }) => sum + seconds, 0);
}

export function clockTextOf(minute: number): string {
  const within =
    ((Math.round(minute) % MINUTES_PER_DAY) + MINUTES_PER_DAY) %
    MINUTES_PER_DAY;
  const hours = Math.floor(within / MINUTES_PER_HOUR);
  const minutes = within % MINUTES_PER_HOUR;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function minuteOfClockText(text: string): number {
  const [hours = 0, minutes = 0] = text.split(":").map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}

export function bedtimeOnTheNight(bedtime: string): number {
  const minute = minuteOfClockText(bedtime);
  return minute >= NOON ? minute - MINUTES_PER_DAY : minute;
}

export function isLate(day: GarminDay, bedtime: string | null): boolean {
  const from = bedMinuteOf(day);
  return bedtime !== null && from !== null && from > bedtimeOnTheNight(bedtime);
}

export function spanOf(day: GarminDay): NightSpan | null {
  return nightSpanOf(day);
}

export interface Dated {
  readonly date: CalendarDateText;
  readonly value: number;
}

export function datedValues(
  days: readonly GarminDay[],
  valueOf: (day: GarminDay) => number | null,
): readonly Dated[] {
  return days.flatMap((day) => {
    const value = valueOf(day);
    return value === null ? [] : [{ date: day.date, value }];
  });
}

export function averageValue(
  days: readonly GarminDay[],
  valueOf: (day: GarminDay) => number | null,
): { readonly value: number; readonly count: number } | null {
  const values = datedValues(days, valueOf).map(({ value }) => value);
  const average = averageOf(values);
  return average === null ? null : { value: average, count: values.length };
}

export function highestOf(values: readonly Dated[]): Dated | undefined {
  return values.reduce<Dated | undefined>(
    (best, each) =>
      best === undefined || each.value > best.value ? each : best,
    undefined,
  );
}

export function lowestOf(values: readonly Dated[]): Dated | undefined {
  return values.reduce<Dated | undefined>(
    (least, each) =>
      least === undefined || each.value < least.value ? each : least,
    undefined,
  );
}

export type RecordWay = "highest" | "lowest";

export function recordNights(
  days: readonly GarminDay[],
  chosen: CalendarDateText,
  valueOf: (day: GarminDay) => number | null,
  way: RecordWay,
): number | null {
  const values = days
    .filter(({ date }) => date <= chosen)
    .map(valueOf)
    .reverse();
  const value = values[0];
  if (value == null) {
    return null;
  }
  const matched = values
    .slice(1)
    .findIndex(
      (earlier) =>
        earlier !== null &&
        (way === "highest" ? earlier >= value : earlier <= value),
    );
  const nights = matched === -1 ? values.length : matched + 1;
  return nights >= LEAST_NIGHTS_FOR_A_RECORD ? nights : null;
}

export function meanDeviation(values: readonly number[]): number | null {
  const mean = averageOf(values);
  return mean === null
    ? null
    : (averageOf(values.map((value) => Math.abs(value - mean))) ?? null);
}
