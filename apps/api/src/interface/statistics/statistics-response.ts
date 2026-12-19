import {
  type StatisticsInsightsResponse,
  type StatisticsStartResponse,
  statisticsInsightsResponseSchema,
  statisticsStartResponseSchema,
} from "@lifeos/contracts";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { Language } from "../../domain/language/language.js";
import { roundTo } from "../../domain/numbers/rounding.js";
import type { DailyValues } from "../../domain/statistics/daily-values.js";
import { delayText, linkText } from "../../domain/statistics/link-wording.js";
import type { SeriesLink } from "../../domain/statistics/series-links.js";
import { STATISTIC_SERIES } from "../../domain/statistics/statistic-series.js";
import type {
  StatisticSeries,
  StatisticsInsights,
} from "../../domain/statistics/statistics-insights.js";
import type { StatisticsStart } from "../../domain/statistics/statistics-start.js";

const VALUE_DECIMALS = 3;

function shownValue(value: number | null): number | null {
  return value === null ? null : roundTo(value, VALUE_DECIMALS);
}

function shownValues(values: DailyValues): (number | null)[] {
  return values.map(shownValue);
}

function toSeries({ key, values, averages, weekdays }: StatisticSeries) {
  const { area, unit } = STATISTIC_SERIES[key];
  return {
    key,
    area,
    unit,
    values: shownValues(values),
    averages: averages === null ? null : shownValues(averages),
    weekdays: weekdays.map(({ average, days }) => ({
      average: shownValue(average),
      days,
    })),
  };
}

function toLink(link: SeriesLink, language: Language) {
  const { first, second, direction, strength, delay, days } = link;
  return {
    first,
    second,
    direction,
    strength,
    delay,
    days,
    text: linkText(link, language),
    delayText: delayText(delay, language),
  };
}

function shownDate(date: CalendarDate | null): string | null {
  return date === null ? null : formatCalendarDate(date);
}

export function toStatisticsStartResponse({
  chosen,
  firstDay,
  from,
}: StatisticsStart): StatisticsStartResponse {
  return statisticsStartResponseSchema.parse({
    chosen: shownDate(chosen),
    firstDay: shownDate(firstDay),
    from: formatCalendarDate(from),
  });
}

export function toStatisticsInsightsResponse(
  {
    asked,
    start,
    period,
    series,
    links,
    readiness,
    sentences,
  }: StatisticsInsights,
  language: Language,
): StatisticsInsightsResponse {
  return statisticsInsightsResponseSchema.parse({
    asked,
    days: period.days,
    start: formatCalendarDate(start),
    from: formatCalendarDate(period.from),
    to: formatCalendarDate(period.to),
    series: series.map(toSeries),
    links: links.map((link) => toLink(link, language)),
    readiness,
    sentences,
  });
}
