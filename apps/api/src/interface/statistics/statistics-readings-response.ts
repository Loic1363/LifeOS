import {
  type StatisticsAftermathResponse,
  type StatisticsBestDaysResponse,
  type StatisticsDriversResponse,
  type StatisticsProgressResponse,
  statisticsAftermathResponseSchema,
  statisticsBestDaysResponseSchema,
  statisticsDriversResponseSchema,
  statisticsProgressResponseSchema,
} from "@lifeos/contracts";
import type { SinceStart } from "../../application/statistics/read-days-since-start.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { Language } from "../../domain/language/language.js";
import { roundTo } from "../../domain/numbers/rounding.js";
import type { Aftermath } from "../../domain/statistics/aftermath.js";
import type { BestDays, DayGroup } from "../../domain/statistics/best-days.js";
import { differenceTexts } from "../../domain/statistics/difference-wording.js";
import type { Drivers } from "../../domain/statistics/drivers.js";
import type {
  Difference,
  GroupAverage,
} from "../../domain/statistics/group-comparison.js";
import { habitArea } from "../../domain/statistics/habits.js";
import type { Progress } from "../../domain/statistics/progress.js";
import type { StatisticSeriesKey } from "../../domain/statistics/statistic-series.js";
import type { StatisticsPeriod } from "../../domain/statistics/statistics-period.js";

const VALUE_DECIMALS = 3;

function countedSince({ from, to, days }: StatisticsPeriod) {
  return {
    start: formatCalendarDate(from),
    to: formatCalendarDate(to),
    days,
  };
}

function toGroup({ average, days }: GroupAverage) {
  return {
    average: average === null ? null : roundTo(average, VALUE_DECIMALS),
    days,
  };
}

function toDifference(
  key: StatisticSeriesKey,
  difference: Difference | null,
  language: Language,
) {
  if (difference === null) {
    return null;
  }
  const { value, low, high, clear } = difference;
  return {
    value: roundTo(value, VALUE_DECIMALS),
    low: roundTo(low, VALUE_DECIMALS),
    high: roundTo(high, VALUE_DECIMALS),
    clear,
    ...differenceTexts(key, difference, language),
  };
}

function toDayGroup(group: DayGroup | null) {
  return group === null
    ? null
    : { limit: group.limit, days: group.positions.length };
}

export function toDriversResponse(
  { period, state, measure, sentence, habits, skipped }: SinceStart<Drivers>,
  language: Language,
): StatisticsDriversResponse {
  return statisticsDriversResponseSchema.parse({
    ...countedSince(period),
    state,
    measure,
    sentence,
    habits: habits.map(({ habit, one, other, difference }) => ({
      habit,
      area: habitArea(habit),
      after: toGroup(one),
      without: toGroup(other),
      difference: toDifference(measure, difference, language),
    })),
    skipped,
  });
}

export function toBestDaysResponse(
  {
    period,
    state,
    measure,
    sentence,
    daysNeeded,
    best,
    worst,
    series,
  }: SinceStart<BestDays>,
  language: Language,
): StatisticsBestDaysResponse {
  return statisticsBestDaysResponseSchema.parse({
    ...countedSince(period),
    state,
    measure,
    sentence,
    daysNeeded,
    best: toDayGroup(best),
    worst: toDayGroup(worst),
    series: series.map(
      ({ key, momentText, measuredTogether, one, other, difference }) => ({
        key,
        momentText,
        measuredTogether,
        best: toGroup(one),
        worst: toGroup(other),
        difference: toDifference(key, difference, language),
      }),
    ),
  });
}

export function toAftermathResponse(
  {
    period,
    state,
    trigger,
    triggerDays,
    sentence,
    rows,
  }: SinceStart<Aftermath>,
  language: Language,
): StatisticsAftermathResponse {
  return statisticsAftermathResponseSchema.parse({
    ...countedSince(period),
    state,
    trigger,
    triggerDays,
    sentence,
    rows: rows.map(({ outcome, measuredTogether, baseline, cells }) => ({
      outcome,
      measuredTogether,
      baseline: toGroup(baseline),
      cells: cells.map(({ momentText, after, difference, strength }) => ({
        momentText,
        after: toGroup(after),
        difference: toDifference(outcome, difference, language),
        strength: roundTo(strength, VALUE_DECIMALS),
      })),
    })),
  });
}

export function toProgressResponse(
  { period, state, daysRemaining, sentence, areas }: SinceStart<Progress>,
  language: Language,
): StatisticsProgressResponse {
  return statisticsProgressResponseSchema.parse({
    ...countedSince(period),
    state,
    daysRemaining,
    sentence,
    areas: areas.map(({ area, series }) => ({
      area,
      series: series.map(({ key, one, other, difference, verdict }) => ({
        key,
        first: toGroup(other),
        last: toGroup(one),
        difference: toDifference(key, difference, language),
        verdict,
      })),
    })),
  });
}
