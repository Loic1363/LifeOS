import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import { parseMinuteOfDay } from "../calendar/time-of-day.js";
import { roundTo } from "../numbers/rounding.js";
import { IssueCollector, type Validated } from "../validation/issue.js";

export const PLAN_CATEGORIES = [
  "home",
  "gym",
  "running",
  "reading",
  "series",
] as const;

export type PlanCategory = (typeof PLAN_CATEGORIES)[number];

export const RHYTHM_KINDS = [
  "weekdays",
  "interval",
  "monthly",
  "goal",
] as const;

export type RhythmKind = (typeof RHYTHM_KINDS)[number];

export const INTERVAL_UNITS = ["days", "weeks"] as const;

export type IntervalUnit = (typeof INTERVAL_UNITS)[number];

export const GOAL_PERIODS = ["week", "month"] as const;

export type GoalPeriod = (typeof GOAL_PERIODS)[number];

export const GOAL_UNITS = [
  "pages",
  "episodes",
  "books",
  "runs",
  "kilometres",
] as const;

export type GoalUnit = (typeof GOAL_UNITS)[number];

export const WEEKDAY_MIN = 1;
export const WEEKDAY_MAX = DAYS_PER_WEEK;
export const INTERVAL_DAYS_MIN = 2;
export const INTERVAL_DAYS_MAX = 365;
export const INTERVAL_COUNT_MIN = 1;
export const TOLERANCE_DAYS_MIN = 0;
export const DAY_OF_MONTH_MIN = 1;
export const DAY_OF_MONTH_MAX = 31;
export const MONTHLY_TOLERANCE_DAYS_MAX = 13;
export const GOAL_AMOUNT_MAX = 10_000;
export const KILOMETRE_DECIMALS = 1;
export const KILOMETRE_STEP = 0.1;

export interface WeekdaysRhythm {
  readonly kind: "weekdays";
  readonly weekdays: readonly number[];
  readonly startMinute: number | null;
  readonly endMinute: number | null;
}

export interface IntervalRhythm {
  readonly kind: "interval";
  readonly every: number;
  readonly unit: IntervalUnit;
  readonly toleranceDays: number;
}

export interface MonthlyRhythm {
  readonly kind: "monthly";
  readonly dayOfMonth: number;
  readonly toleranceDays: number;
}

export interface GoalRhythm {
  readonly kind: "goal";
  readonly period: GoalPeriod;
  readonly unit: GoalUnit;
  readonly amount: number;
}

export type ScheduledRhythm = WeekdaysRhythm | IntervalRhythm | MonthlyRhythm;

export type PlanRhythm = ScheduledRhythm | GoalRhythm;

export type RhythmDraft =
  | {
      readonly kind: "weekdays";
      readonly weekdays: readonly number[];
      readonly startTime: string | null;
      readonly endTime: string | null;
    }
  | {
      readonly kind: "interval";
      readonly every: number;
      readonly unit: string;
      readonly toleranceDays: number;
    }
  | {
      readonly kind: "monthly";
      readonly dayOfMonth: number;
      readonly toleranceDays: number;
    }
  | {
      readonly kind: "goal";
      readonly period: string;
      readonly unit: string;
      readonly amount: number;
    };

export const SCHEDULED_CATEGORIES: readonly PlanCategory[] = [
  "home",
  "gym",
  "running",
];

export const GOAL_UNITS_BY_CATEGORY: Readonly<
  Record<PlanCategory, readonly GoalUnit[]>
> = {
  home: [],
  gym: [],
  running: ["runs", "kilometres"],
  reading: ["pages", "books"],
  series: ["episodes"],
};

const FALLBACK_RHYTHM: PlanRhythm = {
  kind: "weekdays",
  weekdays: [WEEKDAY_MIN],
  startMinute: null,
  endMinute: null,
};

export function isPlanCategory(value: string): value is PlanCategory {
  return PLAN_CATEGORIES.some((category) => category === value);
}

export function isScheduled(rhythm: PlanRhythm): rhythm is ScheduledRhythm {
  return rhythm.kind !== "goal";
}

export function intervalDays(rhythm: IntervalRhythm): number {
  return rhythm.every * (rhythm.unit === "weeks" ? DAYS_PER_WEEK : 1);
}

export function toleranceDaysOf(rhythm: PlanRhythm): number {
  return rhythm.kind === "interval" || rhythm.kind === "monthly"
    ? rhythm.toleranceDays
    : 0;
}

export function staysToBeDone(rhythm: PlanRhythm): boolean {
  return rhythm.kind === "interval" || rhythm.kind === "monthly";
}

export function largestTolerance(daysBetweenOccurrences: number): number {
  return Math.floor((daysBetweenOccurrences - 1) / 2);
}

export function allowsRhythm(
  category: PlanCategory,
  kind: RhythmKind,
): boolean {
  return kind === "goal"
    ? GOAL_UNITS_BY_CATEGORY[category].length > 0
    : SCHEDULED_CATEGORIES.includes(category);
}

function isWholeBetween(
  value: number,
  minimum: number,
  maximum: number,
): boolean {
  return Number.isInteger(value) && value >= minimum && value <= maximum;
}

function wholeBetween(minimum: number, maximum: number): string {
  return `must be a whole number between ${String(minimum)} and ${String(maximum)}`;
}

function weekdaysRhythm(
  draft: Extract<RhythmDraft, { kind: "weekdays" }>,
  collector: IssueCollector,
  path: readonly string[],
): WeekdaysRhythm {
  const weekdays = [...new Set(draft.weekdays)].sort(
    (left, right) => left - right,
  );
  if (
    weekdays.length === 0 ||
    weekdays.some((day) => !isWholeBetween(day, WEEKDAY_MIN, WEEKDAY_MAX))
  ) {
    collector.add(
      [...path, "weekdays"],
      "must hold at least one weekday, 1 for Monday to 7 for Sunday",
    );
  }
  const startMinute =
    draft.startTime === null
      ? null
      : collector.take(
          parseMinuteOfDay(draft.startTime, [...path, "startTime"]),
          null,
        );
  const endMinute =
    draft.endTime === null
      ? null
      : collector.take(
          parseMinuteOfDay(draft.endTime, [...path, "endTime"]),
          null,
        );
  if (draft.endTime !== null && draft.startTime === null) {
    collector.add([...path, "endTime"], "needs a start time");
  }
  if (startMinute !== null && endMinute !== null && endMinute <= startMinute) {
    collector.add([...path, "endTime"], "must be after the start time");
  }
  return { kind: "weekdays", weekdays, startMinute, endMinute };
}

function intervalRhythm(
  draft: Extract<RhythmDraft, { kind: "interval" }>,
  collector: IssueCollector,
  path: readonly string[],
): IntervalRhythm {
  const unit = INTERVAL_UNITS.find((candidate) => candidate === draft.unit);
  if (unit === undefined) {
    collector.add([...path, "unit"], "must be days or weeks");
  }
  const rhythm: IntervalRhythm = {
    kind: "interval",
    every: draft.every,
    unit: unit ?? "days",
    toleranceDays: draft.toleranceDays,
  };
  const days = intervalDays(rhythm);
  if (
    !Number.isInteger(draft.every) ||
    draft.every < INTERVAL_COUNT_MIN ||
    days < INTERVAL_DAYS_MIN ||
    days > INTERVAL_DAYS_MAX
  ) {
    collector.add(
      [...path, "every"],
      `must be a whole number that makes ${String(INTERVAL_DAYS_MIN)} to ${String(INTERVAL_DAYS_MAX)} days`,
    );
    return rhythm;
  }
  const most = largestTolerance(days);
  if (!isWholeBetween(draft.toleranceDays, TOLERANCE_DAYS_MIN, most)) {
    collector.add(
      [...path, "toleranceDays"],
      wholeBetween(TOLERANCE_DAYS_MIN, most),
    );
  }
  return rhythm;
}

function monthlyRhythm(
  draft: Extract<RhythmDraft, { kind: "monthly" }>,
  collector: IssueCollector,
  path: readonly string[],
): MonthlyRhythm {
  if (!isWholeBetween(draft.dayOfMonth, DAY_OF_MONTH_MIN, DAY_OF_MONTH_MAX)) {
    collector.add(
      [...path, "dayOfMonth"],
      wholeBetween(DAY_OF_MONTH_MIN, DAY_OF_MONTH_MAX),
    );
  }
  if (
    !isWholeBetween(
      draft.toleranceDays,
      TOLERANCE_DAYS_MIN,
      MONTHLY_TOLERANCE_DAYS_MAX,
    )
  ) {
    collector.add(
      [...path, "toleranceDays"],
      wholeBetween(TOLERANCE_DAYS_MIN, MONTHLY_TOLERANCE_DAYS_MAX),
    );
  }
  return {
    kind: "monthly",
    dayOfMonth: draft.dayOfMonth,
    toleranceDays: draft.toleranceDays,
  };
}

export function isGoalAmount(unit: GoalUnit, amount: number): boolean {
  if (unit === "kilometres") {
    return (
      amount >= KILOMETRE_STEP &&
      amount <= GOAL_AMOUNT_MAX &&
      roundTo(amount, KILOMETRE_DECIMALS) === amount
    );
  }
  return isWholeBetween(amount, 1, GOAL_AMOUNT_MAX);
}

function goalRhythm(
  draft: Extract<RhythmDraft, { kind: "goal" }>,
  category: PlanCategory,
  collector: IssueCollector,
  path: readonly string[],
): GoalRhythm {
  const period = GOAL_PERIODS.find((candidate) => candidate === draft.period);
  if (period === undefined) {
    collector.add([...path, "period"], "must be week or month");
  }
  const units = GOAL_UNITS_BY_CATEGORY[category];
  const unit = units.find((candidate) => candidate === draft.unit);
  if (unit === undefined) {
    collector.add(
      [...path, "unit"],
      `must be one of ${units.join(", ")} for a ${category} plan`,
    );
  } else if (!isGoalAmount(unit, draft.amount)) {
    collector.add(
      [...path, "amount"],
      unit === "kilometres"
        ? `must be between ${String(KILOMETRE_STEP)} and ${String(GOAL_AMOUNT_MAX)}, with one decimal at most`
        : wholeBetween(1, GOAL_AMOUNT_MAX),
    );
  }
  return {
    kind: "goal",
    period: period ?? "week",
    unit: unit ?? "pages",
    amount: draft.amount,
  };
}

export function createRhythm(
  draft: RhythmDraft,
  category: PlanCategory,
  path: readonly string[] = ["rhythm"],
): Validated<PlanRhythm> {
  const collector = new IssueCollector();
  if (!allowsRhythm(category, draft.kind)) {
    collector.add(
      [...path, "kind"],
      draft.kind === "goal"
        ? `a ${category} plan cannot be a period goal`
        : `a ${category} plan can only be a period goal`,
    );
    return collector.result(() => FALLBACK_RHYTHM);
  }
  const rhythm = ((): PlanRhythm => {
    switch (draft.kind) {
      case "weekdays":
        return weekdaysRhythm(draft, collector, path);
      case "interval":
        return intervalRhythm(draft, collector, path);
      case "monthly":
        return monthlyRhythm(draft, collector, path);
      case "goal":
        return goalRhythm(draft, category, collector, path);
    }
  })();
  return collector.result(() => rhythm);
}

function sameWeekdays(left: WeekdaysRhythm, right: WeekdaysRhythm): boolean {
  return (
    left.weekdays.length === right.weekdays.length &&
    left.weekdays.every((day, index) => day === right.weekdays[index])
  );
}

export function sameOccurrenceDates(
  left: PlanRhythm,
  right: PlanRhythm,
): boolean {
  if (left.kind === "weekdays" && right.kind === "weekdays") {
    return sameWeekdays(left, right);
  }
  if (left.kind === "interval" && right.kind === "interval") {
    return (
      intervalDays(left) === intervalDays(right) &&
      left.toleranceDays === right.toleranceDays
    );
  }
  if (left.kind === "monthly" && right.kind === "monthly") {
    return (
      left.dayOfMonth === right.dayOfMonth &&
      left.toleranceDays === right.toleranceDays
    );
  }
  if (left.kind === "goal" && right.kind === "goal") {
    return (
      left.period === right.period &&
      left.unit === right.unit &&
      left.amount === right.amount
    );
  }
  return false;
}
