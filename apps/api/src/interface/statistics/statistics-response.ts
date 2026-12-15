import {
  type StatisticsInsightsResponse,
  statisticsInsightsResponseSchema,
} from "@lifeos/contracts";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { roundTo } from "../../domain/numbers/rounding.js";
import type { DailyValues } from "../../domain/statistics/daily-values.js";
import { DELAY_TEXTS, linkText } from "../../domain/statistics/link-wording.js";
import type { SeriesLink } from "../../domain/statistics/series-links.js";
import { STATISTIC_SERIES } from "../../domain/statistics/statistic-series.js";
import type {
  StatisticSeries,
  StatisticsInsights,
} from "../../domain/statistics/statistics-insights.js";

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

function toLink(link: SeriesLink) {
  const { first, second, direction, strength, delay, days } = link;
  return {
    first,
    second,
    direction,
    strength,
    delay,
    days,
    text: linkText(link),
    delayText: DELAY_TEXTS[delay],
  };
}

export function toStatisticsInsightsResponse({
  days,
  period,
  series,
  links,
  readiness,
  sentences,
}: StatisticsInsights): StatisticsInsightsResponse {
  return statisticsInsightsResponseSchema.parse({
    days,
    from: formatCalendarDate(period.from),
    to: formatCalendarDate(period.to),
    series: series.map(toSeries),
    links: links.map(toLink),
    readiness,
    sentences,
  });
}
