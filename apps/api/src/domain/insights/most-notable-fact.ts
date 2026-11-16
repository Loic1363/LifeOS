import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { averageFacts } from "./average-rule.js";
import { FACT_RULES, type Fact, extentOf } from "./fact.js";
import { MINIMUM_VALUES } from "./insight-thresholds.js";
import type { Metric } from "./metric.js";
import { recordFacts } from "./record-rule.js";
import type { Series } from "./series.js";
import { type Sides, streakFacts } from "./streak-rule.js";
import { weekFacts } from "./week-rule.js";

export interface MetricSeries {
  readonly metric: Metric;
  readonly series: Series;
  readonly sides?: Sides;
}

export interface NotableFact {
  readonly fact: Fact;
  readonly metric: Metric;
}

function goodFirst(fact: Fact): number {
  return fact.tone === "good" ? 0 : 1;
}

export function moreNotable(left: Fact, right: Fact): number {
  return (
    FACT_RULES.indexOf(left.rule) - FACT_RULES.indexOf(right.rule) ||
    extentOf(right) - extentOf(left) ||
    compareCalendarDates(right.point.date, left.point.date) ||
    goodFirst(left) - goodFirst(right)
  );
}

export function factsOf(
  { metric, series, sides }: MetricSeries,
  today: CalendarDate,
): readonly Fact[] {
  if (series.length < MINIMUM_VALUES) {
    return [];
  }
  return [
    ...recordFacts(series, metric),
    ...streakFacts(series, metric, sides),
    ...weekFacts(series, metric, today),
    ...(metric.comparedWithAverage ? averageFacts(series) : []),
  ];
}

export function mostNotableFact(
  candidates: readonly MetricSeries[],
  today: CalendarDate,
): NotableFact | null {
  const notable = candidates
    .flatMap((candidate) =>
      factsOf(candidate, today).map((fact) => ({
        fact,
        metric: candidate.metric,
      })),
    )
    .sort((left, right) => moreNotable(left.fact, right.fact));
  return notable[0] ?? null;
}
