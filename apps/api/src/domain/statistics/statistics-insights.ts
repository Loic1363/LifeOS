import type { CalendarDate } from "../calendar/calendar-date.js";
import type { Goals } from "../goals/goals.js";
import type { WeeklyTargets } from "../goals/weekly-targets.js";
import type { NextThreshold } from "../weight/next-threshold.js";
import {
  type WeekdayAverage,
  weekAverages,
  weekdayAverages,
} from "./averages.js";
import {
  type DailySeries,
  type DailyValues,
  type StatisticsSources,
  dailySeries,
  latestDaysOf,
} from "./daily-values.js";
import {
  type InsightSentences,
  insightSentences,
} from "./insight-sentences.js";
import {
  type Readiness,
  type SeriesLink,
  readinessOf,
  strongestLinks,
} from "./series-links.js";
import {
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import {
  type StatisticsPeriod,
  periodEndingOn,
  withAverageLead,
} from "./statistics-period.js";
import {
  DAILY_VALUES_UP_TO_DAYS,
  SENTENCE_PERIOD_DAYS,
  type StatisticsPeriodDays,
} from "./statistics-thresholds.js";

export interface StatisticSeries {
  readonly key: StatisticSeriesKey;
  readonly values: DailyValues;
  readonly averages: DailyValues | null;
  readonly weekdays: readonly WeekdayAverage[];
}

export interface StatisticsInsights {
  readonly days: StatisticsPeriodDays;
  readonly period: StatisticsPeriod;
  readonly series: readonly StatisticSeries[];
  readonly links: readonly SeriesLink[];
  readonly readiness: Readiness;
  readonly sentences: InsightSentences & { readonly readiness: Readiness };
}

export interface StatisticsInput {
  readonly today: CalendarDate;
  readonly days: StatisticsPeriodDays;
  readonly sources: StatisticsSources;
  readonly goals: Goals;
  readonly week: Pick<WeeklyTargets, "targets" | "drinks">;
  readonly milestone: NextThreshold | null;
}

interface CrossedPeriod {
  readonly series: DailySeries;
  readonly links: readonly SeriesLink[];
  readonly readiness: Readiness;
}

export function loadedPeriod(
  today: CalendarDate,
  days: StatisticsPeriodDays,
): StatisticsPeriod {
  return withAverageLead(
    periodEndingOn(today, Math.max(days, SENTENCE_PERIOD_DAYS)),
  );
}

export function statisticsInsights({
  today,
  days,
  sources,
  goals,
  week,
  milestone,
}: StatisticsInput): StatisticsInsights {
  const loaded = dailySeries(loadedPeriod(today, days), sources);
  const crossed = (periodDays: number): CrossedPeriod => {
    const series = latestDaysOf(loaded, periodDays);
    return {
      series,
      links: strongestLinks(periodEndingOn(today, periodDays), series),
      readiness: readinessOf(series),
    };
  };
  const period = periodEndingOn(today, days);
  const shown = crossed(days);
  const spoken =
    days === SENTENCE_PERIOD_DAYS ? shown : crossed(SENTENCE_PERIOD_DAYS);
  return {
    days,
    period,
    series: STATISTIC_SERIES_KEYS.map((key) => ({
      key,
      values: shown.series[key],
      averages:
        days <= DAILY_VALUES_UP_TO_DAYS
          ? null
          : weekAverages(loaded[key]).slice(-days),
      weekdays: weekdayAverages(period, shown.series[key]),
    })),
    links: shown.links,
    readiness: shown.readiness,
    sentences: {
      ...insightSentences({
        today,
        series: spoken.series,
        links: spoken.links,
        goals,
        week,
        milestone,
      }),
      readiness: spoken.readiness,
    },
  };
}
