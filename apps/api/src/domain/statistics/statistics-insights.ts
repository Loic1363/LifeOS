import type { CalendarDate } from "../calendar/calendar-date.js";
import type { Goals } from "../goals/goals.js";
import type { WeeklyTargets } from "../goals/weekly-targets.js";
import type { Language } from "../language/language.js";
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
  type AskedPeriod,
  type StatisticsPeriod,
  loadedPeriod,
  sentencePeriod,
  sentencePeriodText,
  shownPeriod,
} from "./statistics-period.js";
import { DAILY_VALUES_UP_TO_DAYS } from "./statistics-thresholds.js";

export interface StatisticSeries {
  readonly key: StatisticSeriesKey;
  readonly values: DailyValues;
  readonly averages: DailyValues | null;
  readonly weekdays: readonly WeekdayAverage[];
}

export interface StatisticsInsights {
  readonly asked: AskedPeriod;
  readonly start: CalendarDate;
  readonly period: StatisticsPeriod;
  readonly series: readonly StatisticSeries[];
  readonly links: readonly SeriesLink[];
  readonly readiness: Readiness;
  readonly sentences: InsightSentences & { readonly readiness: Readiness };
}

export interface StatisticsInput {
  readonly today: CalendarDate;
  readonly language: Language;
  readonly asked: AskedPeriod;
  readonly start: CalendarDate;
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

export function statisticsInsights({
  today,
  language,
  asked,
  start,
  sources,
  goals,
  week,
  milestone,
}: StatisticsInput): StatisticsInsights {
  const loaded = dailySeries(loadedPeriod(asked, start, today), sources);
  const crossed = (over: StatisticsPeriod): CrossedPeriod => {
    const series = latestDaysOf(loaded, over.days);
    return {
      series,
      links: strongestLinks(over, series),
      readiness: readinessOf(series),
    };
  };
  const period = shownPeriod(asked, start, today);
  const spokenPeriod = sentencePeriod(start, today);
  const shown = crossed(period);
  const spoken =
    period.days === spokenPeriod.days ? shown : crossed(spokenPeriod);
  return {
    asked,
    start,
    period,
    series: STATISTIC_SERIES_KEYS.map((key) => ({
      key,
      values: shown.series[key],
      averages:
        period.days <= DAILY_VALUES_UP_TO_DAYS
          ? null
          : weekAverages(loaded[key]).slice(-period.days),
      weekdays: weekdayAverages(period, shown.series[key]),
    })),
    links: shown.links,
    readiness: shown.readiness,
    sentences: {
      ...insightSentences({
        today,
        language,
        periodText: sentencePeriodText(spokenPeriod, language),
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
