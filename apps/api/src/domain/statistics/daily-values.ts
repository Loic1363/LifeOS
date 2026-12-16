import type { CalendarDate } from "../calendar/calendar-date.js";
import { compareCalendarDates } from "../calendar/calendar-date.js";
import { type DayLog, hasRealWeight, isLogged } from "../day/day-log.js";
import {
  alcoholicDrinks,
  coffeeCups,
  volumeMlByType,
} from "../day/day-totals.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../garmin/garmin-records.js";
import { activityDate } from "../garmin/running-distance.js";
import { isRun } from "../garmin/runs.js";
import type { DaySets } from "../gym/gym-session.js";
import { isPlausibleNight } from "../insights/garmin-series.js";
import {
  EPISODE_EQUIVALENT_SECONDS,
  type EpisodeViewing,
  type WatchedVideo,
  englishViewings,
} from "../learning/english-time.js";
import {
  type ReadingMark,
  withPagesRead,
} from "../learning/reading-progress.js";
import {
  STATISTIC_SERIES,
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import { type StatisticsPeriod, dayIndexIn } from "./statistics-period.js";

export type DailyValues = readonly (number | null)[];

export type DailySeries = Readonly<Record<StatisticSeriesKey, DailyValues>>;

export interface StatisticsSources {
  readonly days: readonly DayLog[];
  readonly sleeps: readonly GarminSleep[];
  readonly summaries: readonly GarminDailySummary[];
  readonly activities: readonly GarminActivity[];
  readonly gymDays: readonly DaySets[];
  readonly viewings: readonly EpisodeViewing[];
  readonly videos: readonly WatchedVideo[];
  readonly books: readonly (readonly ReadingMark[])[];
  readonly newWordDays: readonly CalendarDate[];
}

interface DatedAmount {
  readonly date: CalendarDate;
  readonly amount: number | null;
}

function isWithinPeriod(period: StatisticsPeriod, date: CalendarDate): boolean {
  return dayIndexIn(period, date) !== null;
}

function measured(
  period: StatisticsPeriod,
  amounts: readonly DatedAmount[],
): DailyValues {
  const values = Array.from<number | null>({ length: period.days }).fill(null);
  for (const { date, amount } of amounts) {
    const index = dayIndexIn(period, date);
    if (index !== null && amount !== null) {
      values[index] = amount;
    }
  }
  return values;
}

function summed(
  period: StatisticsPeriod,
  amounts: readonly DatedAmount[],
  zeroDays: readonly CalendarDate[],
): DailyValues {
  const values = [
    ...measured(
      period,
      zeroDays.map((date) => ({ date, amount: 0 })),
    ),
  ];
  for (const { date, amount } of amounts) {
    const index = dayIndexIn(period, date);
    if (index !== null) {
      values[index] = (values[index] ?? 0) + (amount ?? 0);
    }
  }
  return values;
}

function fromFirstEntry(
  amounts: readonly DatedAmount[],
  days: readonly CalendarDate[],
): readonly CalendarDate[] {
  const first = amounts.reduce<CalendarDate | null>(
    (earliest, { date }) =>
      earliest === null || compareCalendarDates(date, earliest) < 0
        ? date
        : earliest,
    null,
  );
  return first === null
    ? []
    : days.filter((day) => compareCalendarDates(day, first) >= 0);
}

function positive(amount: number): number | null {
  return amount > 0 ? amount : null;
}

function dayValues(
  period: StatisticsPeriod,
  days: readonly DayLog[],
): Pick<
  DailySeries,
  | "weight"
  | "alcoholicDrinks"
  | "coffee"
  | "water"
  | "outings"
  | "mood"
  | "energy"
> {
  const valuesOf = (amountOf: (day: DayLog) => number | null): DailyValues =>
    measured(
      period,
      days.map((day) => ({ date: day.date, amount: amountOf(day) })),
    );
  return {
    weight: valuesOf((day) => (hasRealWeight(day) ? day.weightKg : null)),
    alcoholicDrinks: valuesOf((day) =>
      isLogged(day) ? alcoholicDrinks(day.drinks) : null,
    ),
    coffee: valuesOf((day) =>
      day.drinks.length > 0 ? coffeeCups(day.drinks) : null,
    ),
    water: valuesOf((day) => positive(volumeMlByType(day.drinks).water)),
    outings: valuesOf((day) => (isLogged(day) ? day.outings.length : null)),
    mood: valuesOf((day) => day.mood),
    energy: valuesOf((day) => day.energy),
  };
}

function garminValues(
  period: StatisticsPeriod,
  { sleeps, summaries, activities }: StatisticsSources,
): Pick<
  DailySeries,
  | "sleepScore"
  | "sleepDuration"
  | "deepSleep"
  | "lightSleep"
  | "remSleep"
  | "awakeTime"
  | "steps"
  | "runningDistance"
  | "restingHeartRate"
  | "stress"
  | "bodyBattery"
> {
  const nights = (
    amountOf: (sleep: GarminSleep) => number | null,
  ): DailyValues =>
    measured(
      period,
      sleeps.map((sleep) => ({ date: sleep.date, amount: amountOf(sleep) })),
    );
  const plausibleNights = (
    amountOf: (sleep: GarminSleep) => number | null,
  ): DailyValues =>
    nights((sleep) => (isPlausibleNight(sleep) ? amountOf(sleep) : null));
  const summaryDays = (
    amountOf: (summary: GarminDailySummary) => number | null,
  ): DailyValues =>
    measured(
      period,
      summaries.map((summary) => ({
        date: summary.date,
        amount: amountOf(summary),
      })),
    );
  return {
    sleepScore: nights((sleep) => sleep.score),
    sleepDuration: plausibleNights((sleep) => sleep.totalSeconds),
    deepSleep: plausibleNights((sleep) => sleep.deepSeconds),
    lightSleep: plausibleNights((sleep) => sleep.lightSeconds),
    remSleep: plausibleNights((sleep) => sleep.remSeconds),
    awakeTime: plausibleNights((sleep) => sleep.awakeSeconds),
    steps: summaryDays((summary) => summary.steps),
    runningDistance: summed(
      period,
      activities
        .filter((activity) => isRun(activity.typeKey))
        .map((run) => ({ date: activityDate(run), amount: run.distanceM })),
      [...summaries, ...sleeps].map((record) => record.date),
    ),
    restingHeartRate: summaryDays((summary) => summary.restingHeartRate),
    stress: summaryDays((summary) => summary.averageStress),
    bodyBattery: summaryDays((summary) => summary.bodyBatteryHighest),
  };
}

export function enteredByHandOn({
  days,
  gymDays,
  viewings,
  videos,
  books,
  newWordDays,
}: Omit<
  StatisticsSources,
  "sleeps" | "summaries" | "activities"
>): readonly CalendarDate[] {
  return [
    ...days.filter(isLogged).map((day) => day.date),
    ...gymDays.map((day) => day.date),
    ...viewings.map((viewing) => viewing.day),
    ...videos.map((video) => video.day),
    ...books.flatMap((marks) => marks.map((mark) => mark.day)),
    ...newWordDays,
  ];
}

function practiceValues(
  period: StatisticsPeriod,
  sources: StatisticsSources,
): Pick<DailySeries, "gymSets" | "englishTime" | "pagesRead" | "newWords"> {
  const days = enteredByHandOn(sources).filter((date) =>
    isWithinPeriod(period, date),
  );
  const practised = (amounts: readonly DatedAmount[]): DailyValues =>
    summed(period, amounts, fromFirstEntry(amounts, days));
  return {
    gymSets: practised(
      sources.gymDays.map((day) => ({ date: day.date, amount: day.sets })),
    ),
    englishTime: practised([
      ...englishViewings(sources.viewings).map((viewing) => ({
        date: viewing.day,
        amount: EPISODE_EQUIVALENT_SECONDS,
      })),
      ...sources.videos.map((video) => ({
        date: video.day,
        amount: video.durationSeconds,
      })),
    ]),
    pagesRead: practised(
      sources.books.flatMap((marks) =>
        withPagesRead(marks).map((entry) => ({
          date: entry.day,
          amount: entry.pagesRead,
        })),
      ),
    ),
    newWords: practised(
      sources.newWordDays.map((date) => ({ date, amount: 1 })),
    ),
  };
}

function withoutUnfinishedDay(values: DailyValues): DailyValues {
  return values.map((value, index) =>
    index === values.length - 1 ? null : value,
  );
}

export function dailySeries(
  period: StatisticsPeriod,
  sources: StatisticsSources,
): DailySeries {
  const all: DailySeries = {
    ...dayValues(period, sources.days),
    ...garminValues(period, sources),
    ...practiceValues(period, sources),
  };
  return Object.fromEntries(
    STATISTIC_SERIES_KEYS.map((key) => [
      key,
      STATISTIC_SERIES[key].knownToday
        ? all[key]
        : withoutUnfinishedDay(all[key]),
    ]),
  ) as unknown as DailySeries;
}

export function latestDaysOf(series: DailySeries, days: number): DailySeries {
  return Object.fromEntries(
    STATISTIC_SERIES_KEYS.map((key) => [key, series[key].slice(-days)]),
  ) as unknown as DailySeries;
}

export function presentValues(values: DailyValues): readonly number[] {
  return values.filter((value) => value !== null);
}
