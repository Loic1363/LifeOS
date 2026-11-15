import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import { type DayLog, isLogged } from "../day/day-log.js";
import { alcoholicDrinks } from "../day/day-totals.js";
import { isAlcoholFree } from "../day/drink-statistics.js";
import {
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
} from "../goals/goals.js";
import {
  ALCOHOL_FEWER_WEEKS_POINTS,
  ALCOHOL_FREE_DAYS_POINTS,
  ALCOHOL_LIMIT_WEEKS_POINTS,
  SCORE_CRITERION_MAXIMUM,
  cappedPoints,
  cappedShare,
} from "./score-rules.js";
import { type ScoreWindow, isWithin } from "./score-window.js";

export interface AlcoholGoals {
  readonly weeklyDrinkLimit: number | null;
  readonly weeklyAlcoholFreeDays: number | null;
}

export interface AlcoholCriterion {
  readonly key: "alcohol";
  readonly points: number;
  readonly maximum: number;
  readonly inputs: {
    readonly weeks: number;
    readonly daysElapsed: number;
    readonly alcoholFreeDays: number;
    readonly alcoholFreeDaysPerWeek: number | null;
    readonly alcoholFreeDaysTarget: number;
    readonly weeklyDrinkLimit: number;
    readonly weeksWithinLimit: number;
    readonly comparedWeeks: number;
    readonly weeksNotAbovePrevious: number;
  };
}

interface DateSpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

interface CountedWeek {
  readonly daysElapsed: number;
  readonly alcoholFreeDays: number;
  readonly drinks: number;
  readonly previousDrinks: number | null;
}

export function alcoholDaysFrom(window: ScoreWindow): CalendarDate {
  return addDays(isoWeekStart(isoWeekOf(window.from)), -DAYS_PER_WEEK);
}

function weekSpansOverlapping(window: ScoreWindow): readonly DateSpan[] {
  const spans: DateSpan[] = [];
  for (
    let start = isoWeekStart(isoWeekOf(window.from));
    compareCalendarDates(start, window.to) <= 0;
    start = addDays(start, DAYS_PER_WEEK)
  ) {
    const end = isoWeekEnd(isoWeekOf(start));
    spans.push({
      from: start,
      to: compareCalendarDates(end, window.to) <= 0 ? end : window.to,
    });
  }
  return spans;
}

function loggedDaysIn(
  days: readonly DayLog[],
  span: DateSpan,
): readonly DayLog[] {
  return days.filter((day) => isWithin(day.date, span) && isLogged(day));
}

function drinksOf(days: readonly DayLog[]): number {
  return days.reduce((total, day) => total + alcoholicDrinks(day.drinks), 0);
}

function sameDaysOfPreviousWeek(span: DateSpan): DateSpan {
  return {
    from: addDays(span.from, -DAYS_PER_WEEK),
    to: addDays(span.to, -DAYS_PER_WEEK),
  };
}

function countedWeeks(
  days: readonly DayLog[],
  window: ScoreWindow,
): readonly CountedWeek[] {
  return weekSpansOverlapping(window).flatMap((span) => {
    const logged = loggedDaysIn(days, span);
    if (logged.length === 0) {
      return [];
    }
    const previous = loggedDaysIn(days, sameDaysOfPreviousWeek(span));
    return [
      {
        daysElapsed: daysBetween(span.from, span.to) + 1,
        alcoholFreeDays: logged.filter(isAlcoholFree).length,
        drinks: drinksOf(logged),
        previousDrinks: previous.length === 0 ? null : drinksOf(previous),
      },
    ];
  });
}

function sumOf(
  weeks: readonly CountedWeek[],
  measure: (week: CountedWeek) => number,
): number {
  return weeks.reduce((total, week) => total + measure(week), 0);
}

function shareOf(count: number, total: number): number {
  return total === 0 ? 0 : count / total;
}

export function alcoholCriterion(
  days: readonly DayLog[],
  window: ScoreWindow,
  goals: AlcoholGoals,
): AlcoholCriterion {
  const maximum = SCORE_CRITERION_MAXIMUM.alcohol;
  const alcoholFreeDaysTarget =
    goals.weeklyAlcoholFreeDays ?? WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT;
  const weeklyDrinkLimit = goals.weeklyDrinkLimit ?? WEEKLY_DRINK_LIMIT_DEFAULT;
  const weeks = countedWeeks(days, window);
  const daysElapsed = sumOf(weeks, (week) => week.daysElapsed);
  const alcoholFreeDays = sumOf(weeks, (week) => week.alcoholFreeDays);
  const weeksWithinLimit = weeks.filter(
    (week) => week.drinks <= weeklyDrinkLimit,
  ).length;
  const compared = weeks.filter((week) => week.previousDrinks !== null);
  const weeksNotAbovePrevious = weeks.filter(
    (week) =>
      week.previousDrinks !== null && week.drinks <= week.previousDrinks,
  ).length;
  const alcoholFreeDaysPerWeek =
    daysElapsed === 0 ? null : (alcoholFreeDays * DAYS_PER_WEEK) / daysElapsed;
  const points =
    alcoholFreeDaysPerWeek === null
      ? 0
      : ALCOHOL_FREE_DAYS_POINTS *
          cappedShare(alcoholFreeDaysPerWeek, alcoholFreeDaysTarget) +
        ALCOHOL_LIMIT_WEEKS_POINTS * shareOf(weeksWithinLimit, weeks.length) +
        ALCOHOL_FEWER_WEEKS_POINTS *
          shareOf(weeksNotAbovePrevious, compared.length);
  return {
    key: "alcohol",
    points: cappedPoints(points, maximum),
    maximum,
    inputs: {
      weeks: weeks.length,
      daysElapsed,
      alcoholFreeDays,
      alcoholFreeDaysPerWeek,
      alcoholFreeDaysTarget,
      weeklyDrinkLimit,
      weeksWithinLimit,
      comparedWeeks: compared.length,
      weeksNotAbovePrevious,
    },
  };
}
