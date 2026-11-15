import { compareCalendarDates } from "../calendar/calendar-date.js";
import { weightForecast } from "./forecast.js";
import type { LoggedWeight } from "./logged-weight.js";
import type { PlanPosition } from "./plan-position.js";
import { type CorridorPosition, planStatus } from "./plan-status.js";
import type { WeightPlan } from "./weight-plan.js";

export const PLAN_HEADLINES = [
  "on_track",
  "faster_than_planned",
  "catching_up",
  "slowing_down",
  "behind_plan",
  "not_enough_data",
] as const;

export type PlanHeadlineCode = (typeof PLAN_HEADLINES)[number];

export const PLAN_HEADLINE_TONES = ["positive", "neutral", "negative"] as const;

export type PlanHeadlineTone = (typeof PLAN_HEADLINE_TONES)[number];

export interface PlanHeadline {
  readonly code: PlanHeadlineCode;
  readonly tone: PlanHeadlineTone;
}

const ON_TRACK: PlanHeadline = { code: "on_track", tone: "positive" };
const SLOWING_DOWN: PlanHeadline = { code: "slowing_down", tone: "neutral" };
const CATCHING_UP: PlanHeadline = { code: "catching_up", tone: "neutral" };
const BEHIND_PLAN: PlanHeadline = { code: "behind_plan", tone: "negative" };
const FASTER_THAN_PLANNED: PlanHeadline = {
  code: "faster_than_planned",
  tone: "neutral",
};
const NOT_ENOUGH_DATA: PlanHeadline = {
  code: "not_enough_data",
  tone: "neutral",
};

function headlineFromTrend(trend: PlanPosition): PlanHeadline {
  if (trend === "no_trend") {
    return NOT_ENOUGH_DATA;
  }
  return trend === "behind" ? BEHIND_PLAN : ON_TRACK;
}

export function planHeadline(
  corridor: CorridorPosition | null,
  trend: PlanPosition,
): PlanHeadline {
  if (corridor === null) {
    return headlineFromTrend(trend);
  }
  if (corridor === "ahead") {
    return FASTER_THAN_PLANNED;
  }
  if (trend === "no_trend") {
    return NOT_ENOUGH_DATA;
  }
  const keepsPace = trend !== "behind";
  if (corridor === "inside") {
    return keepsPace ? ON_TRACK : SLOWING_DOWN;
  }
  return keepsPace ? CATCHING_UP : BEHIND_PLAN;
}

export function planHeadlineOf(
  plan: WeightPlan | null,
  corridor: CorridorPosition | null,
  trend: PlanPosition | null,
): PlanHeadline | null {
  return plan === null ? null : planHeadline(corridor, trend ?? "no_trend");
}

export function planHeadlineAsOf(
  plan: WeightPlan | null,
  latest: LoggedWeight | null,
  weights: readonly LoggedWeight[],
): PlanHeadline | null {
  if (plan === null || latest === null) {
    return null;
  }
  const known = weights.filter(
    (weight) => compareCalendarDates(weight.date, latest.date) <= 0,
  );
  const status = planStatus(plan, latest, latest.date);
  const forecast = weightForecast(known, plan, plan.targetWeightKg);
  return planHeadlineOf(plan, status?.position ?? null, forecast.position);
}
