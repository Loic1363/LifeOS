import type {
  CalendarDateText,
  LoggedWeight,
  PlanHeadlineCode,
  WeightPlanResponse,
} from "@lifeos/contracts";
import {
  addDays,
  daysEndingOn,
  earlierOf,
  toLocalDate,
  type DayRange,
} from "../../data";
import {
  formatDate,
  formatDateDifference,
  formatLongDate,
  formatMonthYear,
  formatWeeklyWeightChange,
  formatWeight,
  formatWeightChange,
  formatWeightRange,
} from "../../style";
import type {
  ChartAnnotation,
  ChartCursor,
  ChartMarker,
  ChartReference,
  DeltaDirection,
  DeltaTrend,
  KpiDelta,
  LineChartBand,
  LineSeries,
  TimeDomain,
} from "../../ui";

export const BODY_PERIODS = ["30D", "90D", "1Y", "All"] as const;

export type BodyPeriod = (typeof BODY_PERIODS)[number];

export const DEFAULT_BODY_PERIOD: BodyPeriod = "All";

export interface BodySources {
  readonly weights: readonly LoggedWeight[];
  readonly plan: WeightPlanResponse | undefined;
  readonly today: CalendarDateText;
  readonly period: BodyPeriod;
  readonly freshStartDate?: CalendarDateText | null | undefined;
}

export const ESTIMATED_NOTE = "Estimated";
export const FRESH_START_MARKER = "Fresh start";

export interface BodyChart {
  readonly summary: string;
  readonly series: readonly LineSeries[];
  readonly band?: LineChartBand;
  readonly reference?: ChartReference;
  readonly annotations: readonly ChartAnnotation[];
  readonly domain: TimeDomain;
  readonly cursor: ChartCursor;
  readonly softDates?: readonly Date[];
  readonly softNote?: string;
  readonly markers?: readonly ChartMarker[];
}

export interface BodyHeader {
  readonly weight: string;
  readonly delta?: KpiDelta;
  readonly comparison: string;
}

export interface BodyStatusRow {
  readonly label: string;
  readonly value: string;
}

export type HeadlineTone = "positive" | "negative" | "neutral";

export interface BodyStatus {
  readonly headline: string;
  readonly headlineTone: HeadlineTone;
  readonly rows: readonly BodyStatusRow[];
  readonly needsGoals: boolean;
}

const PERIOD_DAYS: Readonly<Record<Exclude<BodyPeriod, "All">, number>> = {
  "30D": 30,
  "90D": 90,
  "1Y": 365,
};

const PERIODS_SHOWING_THE_TARGET: readonly BodyPeriod[] = ["1Y", "All"];
const PERIODS_SHOWING_THE_PROJECTION: readonly BodyPeriod[] = ["1Y", "All"];
const PERIODS_MOVING_DAY_BY_DAY: readonly BodyPeriod[] = ["30D", "90D"];
const YEAR_AHEAD_DAYS = 91;
const MINIMUM_BAND_POINTS = 2;
const HUNDREDTHS = 100;

function sorted(dates: readonly (CalendarDateText | null | undefined)[]) {
  return dates
    .filter((date): date is CalendarDateText => typeof date === "string")
    .sort();
}

function yearEnd(
  plan: WeightPlanResponse | undefined,
  today: CalendarDateText,
): CalendarDateText {
  const trend = plan?.trend;
  if (trend === undefined || trend.points.length === 0) {
    return today;
  }
  const cap = addDays(today, YEAR_AHEAD_DAYS);
  const projected = trend.projectedDate;
  return projected === null
    ? cap
    : (sorted([today, earlierOf(projected, cap)]).at(-1) ?? today);
}

export function periodRange({
  weights,
  plan,
  today,
  period,
}: BodySources): DayRange {
  if (period === "1Y") {
    return {
      from: daysEndingOn(today, PERIOD_DAYS["1Y"]).from,
      to: yearEnd(plan, today),
    };
  }
  if (period !== "All") {
    return daysEndingOn(today, PERIOD_DAYS[period]);
  }
  const starts = sorted([
    weights[0]?.date,
    plan?.journey.startDate,
    plan?.plan?.startDate,
  ]);
  const ends = sorted([
    today,
    plan?.plan?.targetDate,
    plan?.trend.points.at(-1)?.date,
  ]);
  return {
    from: starts[0] ?? daysEndingOn(today, PERIOD_DAYS["30D"]).from,
    to: ends.at(-1) ?? today,
  };
}

export function targetOf(plan: WeightPlanResponse | undefined): number | null {
  return plan?.plan?.targetWeightKg ?? plan?.journey.targetWeightKg ?? null;
}

function chartSummary(
  sources: BodySources,
  range: DayRange,
  target: number | null,
): string {
  const inside = sources.weights.filter(
    (weight) => weight.date >= range.from && weight.date <= range.to,
  );
  const latest = inside.at(-1);
  const estimated = inside.filter((weight) => weight.estimated).length;
  const estimatedPart =
    estimated === 0 ? "" : `, ${String(estimated)} of them estimated`;
  const period = `between ${formatLongDate(toLocalDate(range.from))} and ${formatLongDate(toLocalDate(range.to))}`;
  const parts = [
    latest === undefined
      ? `No weight ${period}.`
      : `${String(inside.length)} ${inside.length === 1 ? "weight" : "weights"} ${period}${estimatedPart}, the latest ${formatWeight(latest.weightKg)} on ${formatLongDate(toLocalDate(latest.date))}.`,
    ...(sources.plan?.plan
      ? [
          `The corridor runs from ${formatWeight(sources.plan.plan.startWeightKg)} on ${formatLongDate(toLocalDate(sources.plan.plan.startDate))} to ${formatWeight(sources.plan.plan.targetWeightKg)} on ${formatLongDate(toLocalDate(sources.plan.plan.targetDate))}.`,
        ]
      : []),
    ...(target === null || sources.plan?.plan
      ? []
      : [`The target is ${formatWeight(target)}.`]),
  ];
  return parts.join(" ");
}

function projectionSentence(plan: WeightPlanResponse): string {
  const { kgPerWeek, projectedDate } = plan.trend;
  if (kgPerWeek === null) {
    return "";
  }
  const pace = `At the current pace of ${formatWeeklyWeightChange(kgPerWeek)}`;
  return projectedDate === null
    ? ` ${pace}, the projection does not reach the target.`
    : ` ${pace}, the projection reaches the target in ${formatMonthYear(toLocalDate(projectedDate))}.`;
}

function showsProjection(
  plan: WeightPlanResponse | undefined,
  period: BodyPeriod,
): plan is WeightPlanResponse {
  return (
    PERIODS_SHOWING_THE_PROJECTION.includes(period) &&
    plan !== undefined &&
    plan.trend.points.length > 0
  );
}

export function bodyChart(sources: BodySources): BodyChart {
  const { weights, plan, period } = sources;
  const range = periodRange(sources);
  const points = plan?.points ?? [];
  const target = targetOf(plan);
  const journey = plan?.journey;
  const hasCorridor = points.length >= MINIMUM_BAND_POINTS;
  const estimatedDates = weights
    .filter((weight) => weight.estimated)
    .map((weight) => toLocalDate(weight.date));
  return {
    summary: `${chartSummary(sources, range, target)}${showsProjection(plan, period) ? projectionSentence(plan) : ""}`,
    series: [
      {
        id: "weight",
        label: "Weight",
        tone: "strong",
        points: weights.map((weight) => ({
          date: toLocalDate(weight.date),
          value: weight.weightKg,
        })),
      },
      ...(showsProjection(plan, period)
        ? [
            {
              id: "projection",
              label: "Projection",
              tone: "projection" as const,
              points: plan.trend.points.map((point) => ({
                date: toLocalDate(point.date),
                value: point.weightKg,
              })),
            },
          ]
        : []),
    ],
    ...(hasCorridor
      ? {
          band: {
            label: "Corridor",
            points: points.map((point) => ({
              date: toLocalDate(point.date),
              low: Math.min(point.fastKg, point.slowKg),
              high: Math.max(point.fastKg, point.slowKg),
            })),
          },
        }
      : {}),
    ...(target === null
      ? {}
      : {
          reference: {
            value: target,
            label: `Target ${formatWeight(target)}`,
            widensScale: PERIODS_SHOWING_THE_TARGET.includes(period),
          },
        }),
    annotations:
      journey?.startDate == null || journey.startWeightKg === null
        ? []
        : [
            {
              date: toLocalDate(journey.startDate),
              value: journey.startWeightKg,
              label: `Start ${formatWeight(journey.startWeightKg)}`,
            },
          ],
    domain: { from: toLocalDate(range.from), to: toLocalDate(range.to) },
    cursor: PERIODS_MOVING_DAY_BY_DAY.includes(period) ? "days" : "points",
    ...(estimatedDates.length === 0
      ? {}
      : { softDates: estimatedDates, softNote: ESTIMATED_NOTE }),
    ...(sources.freshStartDate == null
      ? {}
      : {
          markers: [
            {
              date: toLocalDate(sources.freshStartDate),
              label: FRESH_START_MARKER,
            },
          ],
        }),
  };
}

function trendOf(change: number): DeltaTrend {
  if (change === 0) {
    return "flat";
  }
  return change > 0 ? "up" : "down";
}

function directionOf(change: number, wanted: number): DeltaDirection {
  if (change === 0 || wanted === 0) {
    return "neutral";
  }
  return Math.sign(change) === wanted ? "positive" : "negative";
}

export function bodyHeader(
  everyWeight: readonly LoggedWeight[],
  plan: WeightPlanResponse | undefined,
): BodyHeader | null {
  const weights = everyWeight.filter((weight) => !weight.estimated);
  const latest = weights.at(-1);
  if (latest === undefined) {
    return null;
  }
  const weight = formatWeight(latest.weightKg);
  const earlier = weights.at(-2);
  if (earlier === undefined) {
    return {
      weight,
      comparison: `on ${formatDate(toLocalDate(latest.date))}`,
    };
  }
  const change =
    Math.round((latest.weightKg - earlier.weightKg) * HUNDREDTHS) / HUNDREDTHS;
  const target = targetOf(plan);
  const wanted = target === null ? 0 : Math.sign(target - earlier.weightKg);
  return {
    weight,
    delta: {
      direction: directionOf(change, wanted),
      trend: trendOf(change),
      label: formatWeightChange(change),
    },
    comparison: `since ${formatDate(toLocalDate(earlier.date))}`,
  };
}

export const PLAN_HEADLINE_TEXT: Readonly<Record<PlanHeadlineCode, string>> = {
  on_track: "On track",
  faster_than_planned: "Faster than planned",
  catching_up: "Catching up",
  slowing_down: "Slowing down",
  behind_plan: "Behind plan",
  not_enough_data: "Not enough data",
};

const NO_VALUE = "–";

export type NeededPace =
  | { readonly kind: "none" }
  | { readonly kind: "passed" }
  | { readonly kind: "pace"; readonly kgPerWeek: number };

export function neededPaceOf(plan: WeightPlanResponse): NeededPace {
  if (plan.status === null) {
    return { kind: "none" };
  }
  const required = plan.status.requiredKgPerWeek;
  return required === null
    ? { kind: "passed" }
    : { kind: "pace", kgPerWeek: required };
}

export type Arrival =
  | { readonly kind: "none" }
  | { readonly kind: "not-at-this-pace" }
  | {
      readonly kind: "date";
      readonly date: CalendarDateText;
      readonly daysFromTargetDate: number | null;
    };

export function arrivalOf(plan: WeightPlanResponse): Arrival {
  const { projectedDate, daysFromTargetDate, kgPerWeek } = plan.trend;
  if (projectedDate === null) {
    return kgPerWeek === null ? { kind: "none" } : { kind: "not-at-this-pace" };
  }
  return { kind: "date", date: projectedDate, daysFromTargetDate };
}

export function remainingKgOf(
  plan: WeightPlanResponse,
  targetWeightKg: number,
): number | null {
  const latest = plan.journey.latestWeightKg;
  return latest === null
    ? null
    : Math.round(Math.abs(latest - targetWeightKg) * HUNDREDTHS) / HUNDREDTHS;
}

export function hasWeightPlan(plan: WeightPlanResponse): boolean {
  return plan.plan !== null && plan.headline !== null;
}

function currentPaceRow(plan: WeightPlanResponse): BodyStatusRow {
  const { kgPerWeek } = plan.trend;
  return {
    label: "Current pace",
    value:
      kgPerWeek === null
        ? "Not enough weights"
        : formatWeeklyWeightChange(kgPerWeek),
  };
}

function neededPaceRow(plan: WeightPlanResponse): BodyStatusRow {
  const needed = neededPaceOf(plan);
  const value =
    needed.kind === "none"
      ? NO_VALUE
      : needed.kind === "passed"
        ? "Target date passed"
        : formatWeeklyWeightChange(needed.kgPerWeek);
  return { label: "Needed pace", value };
}

function arrivalRow(plan: WeightPlanResponse): BodyStatusRow {
  const arrival = arrivalOf(plan);
  if (arrival.kind !== "date") {
    return {
      label: "Projected arrival",
      value: arrival.kind === "none" ? NO_VALUE : "Not at this pace",
    };
  }
  const month = formatMonthYear(toLocalDate(arrival.date));
  return {
    label: "Projected arrival",
    value:
      arrival.daysFromTargetDate === null
        ? month
        : `${month} · ${formatDateDifference(arrival.daysFromTargetDate)}`,
  };
}

function remainingRow(
  plan: WeightPlanResponse,
  targetWeightKg: number,
): BodyStatusRow {
  const remaining = remainingKgOf(plan, targetWeightKg);
  return {
    label: "Remaining",
    value: remaining === null ? NO_VALUE : formatWeight(remaining),
  };
}

function corridorTodayRows(plan: WeightPlanResponse): BodyStatusRow[] {
  const corridor = plan.corridorToday;
  return corridor === null
    ? []
    : [
        {
          label: "Corridor today",
          value: formatWeightRange(
            Math.min(corridor.fastKg, corridor.slowKg),
            Math.max(corridor.fastKg, corridor.slowKg),
          ),
        },
      ];
}

export function bodyStatus(plan: WeightPlanResponse | undefined): BodyStatus {
  if (plan === undefined) {
    return {
      headline: NO_VALUE,
      headlineTone: "neutral",
      rows: [],
      needsGoals: false,
    };
  }
  if (plan.plan === null || plan.headline === null) {
    return {
      headline: "No weight plan",
      headlineTone: "neutral",
      rows: plan.trend.kgPerWeek === null ? [] : [currentPaceRow(plan)],
      needsGoals: true,
    };
  }
  return {
    headline: PLAN_HEADLINE_TEXT[plan.headline.code],
    headlineTone: plan.headline.tone,
    rows: [
      currentPaceRow(plan),
      neededPaceRow(plan),
      arrivalRow(plan),
      remainingRow(plan, plan.plan.targetWeightKg),
      ...corridorTodayRows(plan),
    ],
    needsGoals: false,
  };
}
