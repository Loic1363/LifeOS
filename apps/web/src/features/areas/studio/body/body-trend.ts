import type { CalendarDateText, LoggedWeight } from "@lifeos/contracts";
import { addDays } from "../../../../data";
import { datesEndingOn, meanOf } from "../garmin-tabs/garmin-tab-days";

export const TREND_DAYS = 7;

export type WeighIns = ReadonlyMap<CalendarDateText, number>;

export interface Milestone {
  readonly date: CalendarDateText;
  readonly kg: number;
}

export function calendarDateOf(date: Date): CalendarDateText {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

export function weighInsOf(weights: readonly LoggedWeight[]): WeighIns {
  return new Map(
    weights
      .filter((weight) => !weight.estimated)
      .map((weight) => [weight.date, weight.weightKg]),
  );
}

export function estimatesOf(weights: readonly LoggedWeight[]): WeighIns {
  return new Map(
    weights
      .filter((weight) => weight.estimated)
      .map((weight) => [weight.date, weight.weightKg]),
  );
}

export function trendOn(
  weighIns: WeighIns,
  date: CalendarDateText,
): number | null {
  return meanOf(
    datesEndingOn(date, TREND_DAYS).flatMap((day) => {
      const kg = weighIns.get(day);
      return kg === undefined ? [] : [kg];
    }),
  );
}

export function datesBetween(
  from: CalendarDateText,
  to: CalendarDateText,
): readonly CalendarDateText[] {
  const dates: CalendarDateText[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    dates.push(date);
  }
  return dates;
}

export function firstWeighInOf(weighIns: WeighIns): CalendarDateText | null {
  let first: CalendarDateText | null = null;
  for (const date of weighIns.keys()) {
    if (first === null || date < first) {
      first = date;
    }
  }
  return first;
}

export function latestWeighInOf(
  weighIns: WeighIns,
  through: CalendarDateText,
): { readonly date: CalendarDateText; readonly kg: number } | null {
  let latest: { date: CalendarDateText; kg: number } | null = null;
  for (const [date, kg] of weighIns) {
    if (date <= through && (latest === null || date > latest.date)) {
      latest = { date, kg };
    }
  }
  return latest;
}

function firstWholeKilogramBelow(startKg: number): number {
  const whole = Math.floor(startKg);
  return whole === startKg ? whole - 1 : whole;
}

export function milestonesOf(
  weighIns: WeighIns,
  start: CalendarDateText,
  startKg: number,
  through: CalendarDateText,
): readonly Milestone[] {
  const milestones: Milestone[] = [];
  let next = firstWholeKilogramBelow(startKg);
  for (const date of datesBetween(start, through)) {
    const trend = trendOn(weighIns, date);
    if (trend === null) {
      continue;
    }
    while (trend < next) {
      milestones.push({ date, kg: next });
      next -= 1;
    }
  }
  return milestones;
}

export function trendWantedSign(
  startKg: number | null,
  targetKg: number | null,
): number {
  if (startKg === null || targetKg === null) {
    return 0;
  }
  return Math.sign(targetKg - startKg);
}
