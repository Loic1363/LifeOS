import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import { SCORE_CRITERION_MAXIMUM, cappedShare } from "./score-rules.js";
import type { ScoreWindow } from "./score-window.js";

export const WEEKLY_CAPPED_CRITERIA = [
  "gym",
  "englishEpisodes",
  "reading",
  "vocabulary",
  "outings",
] as const;

export type WeeklyCappedKey = (typeof WEEKLY_CAPPED_CRITERIA)[number];

export interface DatedCount {
  readonly date: CalendarDate;
  readonly count: number;
}

export interface WeeklyCappedInputs {
  readonly count: number;
  readonly weeklyTarget: number;
  readonly cappedCount: number;
  readonly windowTarget: number;
}

export interface WeeklyCappedCriterion<
  Key extends WeeklyCappedKey = WeeklyCappedKey,
> {
  readonly key: Key;
  readonly points: number;
  readonly maximum: number;
  readonly inputs: WeeklyCappedInputs;
}

export interface WeekPart {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly days: number;
}

function laterOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) >= 0 ? left : right;
}

function earlierOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) <= 0 ? left : right;
}

export function weekPartsOf(window: ScoreWindow): readonly WeekPart[] {
  const parts: WeekPart[] = [];
  for (
    let monday = isoWeekStart(isoWeekOf(window.from));
    compareCalendarDates(monday, window.to) <= 0;
    monday = addDays(monday, DAYS_PER_WEEK)
  ) {
    const from = laterOf(monday, window.from);
    const to = earlierOf(addDays(monday, DAYS_PER_WEEK - 1), window.to);
    parts.push({ from, to, days: daysBetween(from, to) + 1 });
  }
  return parts;
}

function countWithin(counts: readonly DatedCount[], part: WeekPart): number {
  return counts.reduce(
    (total, { date, count }) =>
      compareCalendarDates(date, part.from) >= 0 &&
      compareCalendarDates(date, part.to) <= 0
        ? total + count
        : total,
    0,
  );
}

export function weeklyCappedInputs(
  counts: readonly DatedCount[],
  window: ScoreWindow,
  weeklyTarget: number,
): WeeklyCappedInputs {
  let count = 0;
  let cappedCount = 0;
  let windowTarget = 0;
  for (const part of weekPartsOf(window)) {
    const target = (weeklyTarget * part.days) / DAYS_PER_WEEK;
    const counted = countWithin(counts, part);
    count += counted;
    cappedCount += Math.min(counted, target);
    windowTarget += target;
  }
  return { count, weeklyTarget, cappedCount, windowTarget };
}

export function weeklyCappedCriterion<Key extends WeeklyCappedKey>(
  key: Key,
  counts: readonly DatedCount[],
  window: ScoreWindow,
  weeklyTarget: number,
): WeeklyCappedCriterion<Key> {
  const maximum = SCORE_CRITERION_MAXIMUM[key];
  const inputs = weeklyCappedInputs(counts, window, weeklyTarget);
  return {
    key,
    points: maximum * cappedShare(inputs.cappedCount, inputs.windowTarget),
    maximum,
    inputs,
  };
}
