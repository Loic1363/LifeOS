import { IssueCollector, type Validated } from "../validation/issue.js";
import { type ChartType, chartSeriesProblem } from "./chart-rules.js";
import {
  type StatisticSeriesKey,
  isStatisticSeriesKey,
} from "./statistic-series.js";
import type { AskedPeriod } from "./statistics-period.js";

export const CHART_TITLE_MIN_LENGTH = 1;
export const CHART_TITLE_MAX_LENGTH = 60;

export interface ChartDetails {
  readonly title: string;
  readonly type: ChartType;
  readonly series: readonly StatisticSeriesKey[];
  readonly period: AskedPeriod;
}

export interface StatisticsChart extends ChartDetails {
  readonly id: number;
}

export interface ChartDraft extends Omit<ChartDetails, "series"> {
  readonly series: readonly string[];
}

const WHITESPACE_RUN = /\s+/g;

export function createChartDetails(draft: ChartDraft): Validated<ChartDetails> {
  const collector = new IssueCollector();
  const title = draft.title.replace(WHITESPACE_RUN, " ").trim();
  if (
    title.length < CHART_TITLE_MIN_LENGTH ||
    title.length > CHART_TITLE_MAX_LENGTH
  ) {
    collector.add(
      ["title"],
      `must be between ${String(CHART_TITLE_MIN_LENGTH)} and ${String(CHART_TITLE_MAX_LENGTH)} characters`,
    );
  }
  const series = draft.series.filter(isStatisticSeriesKey);
  if (series.length < draft.series.length) {
    const unknown = draft.series.filter((key) => !isStatisticSeriesKey(key));
    collector.add(
      ["series"],
      `must be known series, not ${unknown.join(", ")}`,
    );
  } else {
    const problem = chartSeriesProblem(draft.type, series);
    if (problem !== null) {
      collector.add(["series"], problem);
    }
  }
  return collector.result(() => ({
    title,
    type: draft.type,
    series,
    period: draft.period,
  }));
}

export function reorderedChartIds(
  currentIds: readonly number[],
  requestedIds: readonly number[],
): Validated<readonly number[]> {
  const collector = new IssueCollector();
  const requested = new Set(requestedIds);
  if (
    requested.size !== requestedIds.length ||
    requested.size !== currentIds.length ||
    currentIds.some((id) => !requested.has(id))
  ) {
    collector.add(["chartIds"], "must name every chart exactly once");
  }
  return collector.result(() => requestedIds);
}
