import {
  type CalendarDate,
  calendarDatesEqual,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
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
  "other",
] as const;

export type PlanCategory = (typeof PLAN_CATEGORIES)[number];

export const RHYTHM_KINDS = ["weekdays", "frequency"] as const;

export type RhythmKind = (typeof RHYTHM_KINDS)[number];

export const GOAL_PERIODS = ["week", "month"] as const;

export type GoalPeriod = (typeof GOAL_PERIODS)[number];

export const GOAL_UNITS = [
  "times",
  "pages",
  "episodes",
  "books",
  "kilometres",
  "runs",
] as const;

export type GoalUnit = (typeof GOAL_UNITS)[number];

export const TIMES_UNIT = "times" satisfies GoalUnit;

export const WEEKDAY_MIN = 1;
export const WEEKDAY_MAX = DAYS_PER_WEEK;
export const EVERY_WEEKS_MIN = 1;
export const FIXED_DAYS_EVERY_WEEKS_MAX = 12;
export const FREQUENCY_EVERY_WEEKS_MAX = 4;
export const WEEKS_COUNTED_IN_A_MONTH = 4;
export const GOAL_AMOUNT_MAX = 10_000;
export const KILOMETRE_DECIMALS = 1;
export const KILOMETRE_STEP = 0.1;

export interface WeekdaysRhythm {
  readonly kind: "weekdays";
  readonly weekdays: readonly number[];
  readonly everyWeeks: number;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly endsOn: CalendarDate | null;
}

export interface FrequencyRhythm {
  readonly kind: "frequency";
  readonly period: GoalPeriod;
  readonly everyWeeks: number;
  readonly unit: GoalUnit;
  readonly amount: number;
}

export type PlanRhythm = WeekdaysRhythm | FrequencyRhythm;

export type RhythmDraft =
  | {
      readonly kind: "weekdays";
      readonly weekdays: readonly number[];
      readonly everyWeeks: number;
      readonly startTime: string | null;
      readonly endTime: string | null;
      readonly endsOn: string | null;
    }
  | {
      readonly kind: "frequency";
      readonly period: string;
      readonly everyWeeks: number;
      readonly unit: string;
      readonly amount: number;
    };

export const GOAL_UNITS_BY_CATEGORY: Readonly<
  Record<PlanCategory, readonly GoalUnit[]>
> = {
  home: ["times"],
  gym: ["times"],
  running: ["times", "kilometres"],
  reading: ["times", "pages", "books"],
  series: ["times", "episodes"],
  other: ["times"],
};

export function isPlanCategory(value: string): value is PlanCategory {
  return PLAN_CATEGORIES.some((category) => category === value);
}

export function countsTimes(rhythm: PlanRhythm): rhythm is FrequencyRhythm {
  return rhythm.kind === "frequency" && rhythm.unit === TIMES_UNIT;
}

export function weeksOfPeriod(
  rhythm: Pick<FrequencyRhythm, "period" | "everyWeeks">,
): number {
  return rhythm.period === "month"
    ? WEEKS_COUNTED_IN_A_MONTH
    : rhythm.everyWeeks;
}

export function mostTimesIn(
  rhythm: Pick<FrequencyRhythm, "period" | "everyWeeks">,
): number {
  return weeksOfPeriod(rhythm) * DAYS_PER_WEEK;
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
  if (
    !isWholeBetween(
      draft.everyWeeks,
      EVERY_WEEKS_MIN,
      FIXED_DAYS_EVERY_WEEKS_MAX,
    )
  ) {
    collector.add(
      [...path, "everyWeeks"],
      wholeBetween(EVERY_WEEKS_MIN, FIXED_DAYS_EVERY_WEEKS_MAX),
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
  const endsOn =
    draft.endsOn === null
      ? null
      : collector.take(
          parseCalendarDate(draft.endsOn, [...path, "endsOn"]),
          null,
        );
  return {
    kind: "weekdays",
    weekdays,
    everyWeeks: draft.everyWeeks,
    startMinute,
    endMinute,
    endsOn,
  };
}

export function isGoalAmount(
  unit: GoalUnit,
  amount: number,
  mostTimes: number = GOAL_AMOUNT_MAX,
): boolean {
  if (unit === "kilometres") {
    return (
      amount >= KILOMETRE_STEP &&
      amount <= GOAL_AMOUNT_MAX &&
      roundTo(amount, KILOMETRE_DECIMALS) === amount
    );
  }
  return isWholeBetween(
    amount,
    1,
    unit === TIMES_UNIT ? mostTimes : GOAL_AMOUNT_MAX,
  );
}

function amountFault(unit: GoalUnit, mostTimes: number): string {
  if (unit === "kilometres") {
    return `must be between ${String(KILOMETRE_STEP)} and ${String(GOAL_AMOUNT_MAX)}, with one decimal at most`;
  }
  return wholeBetween(1, unit === TIMES_UNIT ? mostTimes : GOAL_AMOUNT_MAX);
}

function frequencyRhythm(
  draft: Extract<RhythmDraft, { kind: "frequency" }>,
  category: PlanCategory,
  collector: IssueCollector,
  path: readonly string[],
): FrequencyRhythm {
  const period = GOAL_PERIODS.find((candidate) => candidate === draft.period);
  if (period === undefined) {
    collector.add([...path, "period"], "must be week or month");
  }
  const mostWeeks =
    period === "month" ? EVERY_WEEKS_MIN : FREQUENCY_EVERY_WEEKS_MAX;
  const everyWeeksIsValid = isWholeBetween(
    draft.everyWeeks,
    EVERY_WEEKS_MIN,
    mostWeeks,
  );
  if (!everyWeeksIsValid) {
    collector.add(
      [...path, "everyWeeks"],
      period === "month"
        ? "must be 1 for a period of a month"
        : wholeBetween(EVERY_WEEKS_MIN, FREQUENCY_EVERY_WEEKS_MAX),
    );
  }
  const shape = {
    period: period ?? "week",
    everyWeeks: everyWeeksIsValid ? draft.everyWeeks : EVERY_WEEKS_MIN,
  };
  const units = GOAL_UNITS_BY_CATEGORY[category];
  const unit = units.find((candidate) => candidate === draft.unit);
  if (unit === undefined) {
    collector.add(
      [...path, "unit"],
      `must be one of ${units.join(", ")} for a ${category} plan`,
    );
  } else if (!isGoalAmount(unit, draft.amount, mostTimesIn(shape))) {
    collector.add([...path, "amount"], amountFault(unit, mostTimesIn(shape)));
  }
  return {
    kind: "frequency",
    ...shape,
    unit: unit ?? TIMES_UNIT,
    amount: draft.amount,
  };
}

export function createRhythm(
  draft: RhythmDraft,
  category: PlanCategory,
  path: readonly string[] = ["rhythm"],
): Validated<PlanRhythm> {
  const collector = new IssueCollector();
  const rhythm =
    draft.kind === "weekdays"
      ? weekdaysRhythm(draft, collector, path)
      : frequencyRhythm(draft, category, collector, path);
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
    return sameWeekdays(left, right) && left.everyWeeks === right.everyWeeks;
  }
  if (left.kind === "frequency" && right.kind === "frequency") {
    return (
      left.period === right.period &&
      left.everyWeeks === right.everyWeeks &&
      left.unit === right.unit &&
      left.amount === right.amount
    );
  }
  return false;
}

export function sameEndDate(left: PlanRhythm, right: PlanRhythm): boolean {
  const endOf = (rhythm: PlanRhythm): CalendarDate | null =>
    rhythm.kind === "weekdays" ? rhythm.endsOn : null;
  const leftEnd = endOf(left);
  const rightEnd = endOf(right);
  return leftEnd === null || rightEnd === null
    ? leftEnd === rightEnd
    : calendarDatesEqual(leftEnd, rightEnd);
}
