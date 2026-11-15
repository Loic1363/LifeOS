import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysInMonth,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, isLogged } from "./day-log.js";
import { alcoholicKcal } from "./day-totals.js";
import { bodyWeightKgOf } from "./drink-energy.js";

export const PROJECTION_WINDOW_DAYS = 28;
export const PROJECTION_MINIMUM_LOGGED_DAYS = 7;
export const EARLIER_WEIGH_IN_MAX_DAYS = 30;

export interface WeightChangeWithoutAlcohol {
  readonly actualChangeKg: number;
  readonly withoutAlcoholChangeKg: number;
}

export interface NextMonthAlcohol {
  readonly kg: number;
  readonly days: number;
}

export interface AlcoholWeightImpact {
  readonly monthKg: number;
  readonly withoutAlcohol: WeightChangeWithoutAlcohol | null;
  readonly nextMonth: NextMonthAlcohol | null;
}

export interface AlcoholWeightImpactInput {
  readonly date: CalendarDate;
  readonly days: readonly DayLog[];
}

interface WeighIn {
  readonly date: CalendarDate;
  readonly weightKg: number;
}

const TENTHS = 10;
const DECEMBER = 12;

function toOneDecimal(value: number): number {
  const rounded = Math.round(value * TENTHS) / TENTHS;
  return rounded === 0 ? 0 : rounded;
}

function firstOfMonth(date: CalendarDate): CalendarDate {
  return unsafeCalendarDate(date.year, date.month, 1);
}

function between(
  days: readonly DayLog[],
  from: CalendarDate,
  to: CalendarDate,
): readonly DayLog[] {
  return days
    .filter(
      (day) =>
        compareCalendarDates(day.date, from) >= 0 &&
        compareCalendarDates(day.date, to) <= 0,
    )
    .sort((left, right) => compareCalendarDates(left.date, right.date));
}

function weighInsOf(days: readonly DayLog[]): readonly WeighIn[] {
  return days.flatMap((day) =>
    day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }],
  );
}

function alcoholicKcalOf(days: readonly DayLog[]): number {
  return days.reduce((kcal, day) => kcal + alcoholicKcal(day.drinks), 0);
}

function projectionWindowStart(date: CalendarDate): CalendarDate {
  return addDays(date, 1 - PROJECTION_WINDOW_DAYS);
}

function earliestEarlierWeighIn(date: CalendarDate): CalendarDate {
  return addDays(firstOfMonth(date), -EARLIER_WEIGH_IN_MAX_DAYS);
}

export function weightImpactStart(date: CalendarDate): CalendarDate {
  const window = projectionWindowStart(date);
  const earlier = earliestEarlierWeighIn(date);
  return compareCalendarDates(window, earlier) < 0 ? window : earlier;
}

export function daysInNextMonth(date: CalendarDate): number {
  return date.month === DECEMBER
    ? daysInMonth(date.year + 1, 1)
    : daysInMonth(date.year, date.month + 1);
}

function startingWeighIn(
  days: readonly DayLog[],
  date: CalendarDate,
  inMonth: readonly WeighIn[],
): WeighIn | null {
  const first = inMonth[0];
  if (first === undefined) {
    return null;
  }
  if (inMonth.length > 1) {
    return first;
  }
  const monthStart = firstOfMonth(date);
  return (
    weighInsOf(
      between(days, earliestEarlierWeighIn(date), addDays(monthStart, -1)),
    ).at(-1) ?? null
  );
}

function withoutAlcohol(
  days: readonly DayLog[],
  date: CalendarDate,
  monthKg: number,
): WeightChangeWithoutAlcohol | null {
  const inMonth = weighInsOf(between(days, firstOfMonth(date), date));
  const latest = inMonth.at(-1);
  const start = startingWeighIn(days, date, inMonth);
  if (latest === undefined || start === null) {
    return null;
  }
  const actualChangeKg = toOneDecimal(latest.weightKg - start.weightKg);
  return {
    actualChangeKg,
    withoutAlcoholChangeKg: toOneDecimal(actualChangeKg - monthKg),
  };
}

function nextMonth(
  days: readonly DayLog[],
  date: CalendarDate,
): NextMonthAlcohol | null {
  const logged = between(days, projectionWindowStart(date), date).filter(
    isLogged,
  );
  if (logged.length < PROJECTION_MINIMUM_LOGGED_DAYS) {
    return null;
  }
  const dailyKcal = alcoholicKcalOf(logged) / logged.length;
  const monthDays = daysInNextMonth(date);
  return {
    kg: toOneDecimal(bodyWeightKgOf(dailyKcal * monthDays)),
    days: monthDays,
  };
}

export function alcoholWeightImpact({
  date,
  days,
}: AlcoholWeightImpactInput): AlcoholWeightImpact {
  const monthKg = toOneDecimal(
    bodyWeightKgOf(alcoholicKcalOf(between(days, firstOfMonth(date), date))),
  );
  return {
    monthKg,
    withoutAlcohol: withoutAlcohol(days, date, monthKg),
    nextMonth: nextMonth(days, date),
  };
}
