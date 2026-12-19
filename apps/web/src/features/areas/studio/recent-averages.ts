import {
  INSIGHT_AVERAGE_PERIODS,
  INSIGHT_NIGHT_SECONDS,
  type CalendarDateText,
  type DaySummary,
  type GarminDay,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { isoWeekOf } from "../../../data";
import { averageOf, lastDays, presentValues } from "../garmin-view";

export interface PeriodAverage {
  readonly value: number;
  readonly periods: number;
}

export function recentAverage(values: readonly number[]): PeriodAverage | null {
  const recent = lastDays(values, INSIGHT_AVERAGE_PERIODS);
  const value = averageOf(recent);
  return value === null ? null : { value, periods: recent.length };
}

export interface DrinksAverages {
  readonly drinks: PeriodAverage | null;
  readonly alcoholFreeDays: PeriodAverage | null;
  readonly energy: PeriodAverage | null;
  readonly water: PeriodAverage | null;
  readonly coffee: PeriodAverage | null;
}

export const NO_DRINKS_AVERAGES: DrinksAverages = {
  drinks: null,
  alcoholFreeDays: null,
  energy: null,
  water: null,
  coffee: null,
};

export function drinksAveragesOf(
  weeks: readonly WeekProgressResponse[],
  days: readonly DaySummary[],
  today: CalendarDateText,
): DrinksAverages {
  const currentWeek = isoWeekOf(today);
  const completeWeeks = weeks.filter(
    (week) => week.isoWeek < currentWeek && week.loggedDays > 0,
  );
  const completeDays = days.filter((day) => day.date < today && day.logged);
  const weekly = (measure: (week: WeekProgressResponse) => number) =>
    recentAverage(completeWeeks.map(measure));
  const daily = (measure: (day: DaySummary) => number) =>
    recentAverage(completeDays.map(measure));
  return {
    drinks: weekly((week) => week.alcohol.drinks),
    alcoholFreeDays: weekly((week) => week.alcohol.alcoholFreeDays),
    energy: weekly((week) => week.drinksEnergy.alcoholicKcal),
    water: daily((day) => day.waterMl),
    coffee: daily((day) => day.coffeeCups),
  };
}

export interface SleepAverages {
  readonly score: PeriodAverage | null;
  readonly asleep: PeriodAverage | null;
}

export const NO_SLEEP_AVERAGES: SleepAverages = { score: null, asleep: null };

function countedSleepOf({ sleep }: GarminDay): number | null {
  const seconds = sleep?.totalSeconds ?? null;
  return seconds === null ||
    seconds < INSIGHT_NIGHT_SECONDS.minimum ||
    seconds > INSIGHT_NIGHT_SECONDS.maximum
    ? null
    : Math.min(seconds, INSIGHT_NIGHT_SECONDS.cap);
}

export function sleepAveragesOf(nights: readonly GarminDay[]): SleepAverages {
  return {
    score: recentAverage(
      presentValues(nights, ({ sleep }) => sleep?.score ?? null),
    ),
    asleep: recentAverage(presentValues(nights, countedSleepOf)),
  };
}
