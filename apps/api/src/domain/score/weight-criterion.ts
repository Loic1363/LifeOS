import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import type { LoggedWeight } from "../weight/logged-weight.js";
import {
  type PlanHeadlineCode,
  planHeadlineAsOf,
} from "../weight/plan-headline.js";
import { trendWindowEndingOn } from "../weight/trend.js";
import type { WeightPlan } from "../weight/weight-plan.js";
import {
  SCORE_CRITERION_MAXIMUM,
  WEIGHT_HEADLINE_POINTS,
  WEIGHT_POINTS_WITHOUT_HEADLINE,
  cappedPoints,
} from "./score-rules.js";
import { type ScoreWindow, isWithin } from "./score-window.js";

export interface WeightCriterion {
  readonly key: "weight";
  readonly points: number;
  readonly maximum: number;
  readonly inputs: {
    readonly headline: PlanHeadlineCode | null;
    readonly weightKg: number | null;
    readonly weightDate: CalendarDate | null;
  };
}

export function weightsFrom(window: ScoreWindow): CalendarDate {
  return trendWindowEndingOn(window.from).from;
}

function latestWithin(
  weights: readonly LoggedWeight[],
  window: ScoreWindow,
  countedFrom: CalendarDate | null,
): LoggedWeight | null {
  return weights
    .filter(
      (weight) =>
        isWithin(weight.date, window) &&
        (countedFrom === null ||
          compareCalendarDates(weight.date, countedFrom) >= 0),
    )
    .reduce<LoggedWeight | null>(
      (latest, weight) =>
        latest === null || compareCalendarDates(weight.date, latest.date) > 0
          ? weight
          : latest,
      null,
    );
}

export function weightCriterion(
  weights: readonly LoggedWeight[],
  window: ScoreWindow,
  plan: WeightPlan | null,
  countedFrom: CalendarDate | null = null,
): WeightCriterion {
  const maximum = SCORE_CRITERION_MAXIMUM.weight;
  const latest = latestWithin(weights, window, countedFrom);
  const headline = planHeadlineAsOf(plan, latest, weights);
  return {
    key: "weight",
    points: cappedPoints(
      headline === null
        ? WEIGHT_POINTS_WITHOUT_HEADLINE
        : WEIGHT_HEADLINE_POINTS[headline.code],
      maximum,
    ),
    maximum,
    inputs: {
      headline: headline?.code ?? null,
      weightKg: latest?.weightKg ?? null,
      weightDate: latest?.date ?? null,
    },
  };
}
