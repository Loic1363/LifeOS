import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { corridorAt } from "../weight/corridor.js";
import type { LoggedWeight } from "../weight/logged-weight.js";
import { corridorPosition } from "../weight/plan-status.js";
import type { WeightPlan } from "../weight/weight-plan.js";
import { weightMetric } from "./chart-metrics.js";
import type { StreakSide } from "./fact.js";
import type { Polarity } from "./metric.js";
import { seriesOf } from "./metric-series.js";
import type { MetricSeries } from "./most-notable-fact.js";
import type { Sides } from "./streak-rule.js";

export interface WeightHistory {
  readonly weights: readonly LoggedWeight[];
  readonly plan: WeightPlan | null;
  readonly targetWeightKg: number | null;
}

export function weightPolarity(
  latestWeightKg: number | null,
  targetWeightKg: number | null,
): Polarity {
  if (
    latestWeightKg === null ||
    targetWeightKg === null ||
    latestWeightKg === targetWeightKg
  ) {
    return "neutral";
  }
  return targetWeightKg > latestWeightKg ? "higher" : "lower";
}

export function planSide(
  plan: WeightPlan,
  weight: LoggedWeight,
): StreakSide | null {
  if (compareCalendarDates(weight.date, plan.startDate) < 0) {
    return null;
  }
  const { fastKg, slowKg } = corridorAt(plan, weight.date);
  return corridorPosition(plan, weight.weightKg, fastKg, slowKg) === "behind"
    ? "behindPlan"
    : "onPlan";
}

function inOrder(weights: readonly LoggedWeight[]): readonly LoggedWeight[] {
  return [...weights].sort((left, right) =>
    compareCalendarDates(left.date, right.date),
  );
}

export function weightCandidates(
  { weights, plan, targetWeightKg }: WeightHistory,
  today: CalendarDate,
): readonly MetricSeries[] {
  const known = inOrder(weights).filter(
    (weight) => compareCalendarDates(weight.date, today) <= 0,
  );
  const target = plan?.targetWeightKg ?? targetWeightKg;
  const metric = weightMetric(
    weightPolarity(known.at(-1)?.weightKg ?? null, target),
  );
  const series = seriesOf(
    metric,
    known.map((weight) => ({ date: weight.date, value: weight.weightKg })),
    today,
  );
  const sides: Sides | undefined =
    plan === null ? undefined : known.map((weight) => planSide(plan, weight));
  return [{ metric, series, ...(sides === undefined ? {} : { sides }) }];
}
