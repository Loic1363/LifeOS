import { formatDate } from "./date-time";
import { formatOrdinal, formatTimeRange, kilometresParts } from "./quantities";

export type PlanCategoryName =
  "home" | "gym" | "running" | "reading" | "series";

export type PlanStateName =
  "planned" | "done" | "declined" | "postponed" | "missed";

export type PlanGoalUnitName =
  "pages" | "episodes" | "books" | "runs" | "kilometres";

export type PlanGoalPeriodName = "week" | "month";

export type PlanRhythmWords =
  | {
      readonly kind: "weekdays";
      readonly weekdays: readonly number[];
      readonly startTime: string | null;
      readonly endTime: string | null;
    }
  | {
      readonly kind: "interval";
      readonly every: number;
      readonly unit: "days" | "weeks";
      readonly toleranceDays: number;
    }
  | {
      readonly kind: "monthly";
      readonly dayOfMonth: number;
      readonly toleranceDays: number;
    }
  | {
      readonly kind: "goal";
      readonly period: PlanGoalPeriodName;
      readonly unit: PlanGoalUnitName;
      readonly amount: number;
    };

export interface PlanOutcomeCounts {
  readonly done: number;
  readonly declined: number;
  readonly missed: number;
}

const SEPARATOR = " · ";
const LAST_DAY_OF_SHORT_MONTHS = 29;
const PERCENT = 100;

export const PLAN_WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const PLAN_WEEKDAY_INITIALS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

export const PLAN_CATEGORY_LABELS: Readonly<Record<PlanCategoryName, string>> =
  {
    home: "Home",
    gym: "Gym",
    running: "Running",
    reading: "Reading",
    series: "Series",
  };

export const PLAN_STATE_LABELS: Readonly<Record<PlanStateName, string>> = {
  planned: "Planned",
  done: "Done",
  declined: "Declined",
  postponed: "Postponed",
  missed: "Missed",
};

const GOAL_UNIT_NOUNS: Readonly<
  Record<Exclude<PlanGoalUnitName, "kilometres">, string>
> = {
  pages: "page",
  episodes: "episode",
  books: "book",
  runs: "run",
};

function counted(count: number, singular: string): string {
  return `${String(count)} ${count === 1 ? singular : `${singular}s`}`;
}

function listed(words: readonly string[]): string {
  if (words.length <= 1) {
    return words.join("");
  }
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1) ?? ""}`;
}

export function formatPlanWeekday(weekday: number): string {
  return PLAN_WEEKDAY_NAMES[weekday - 1] ?? "";
}

export function formatPlanAmount(
  amount: number,
  unit: PlanGoalUnitName,
): string {
  if (unit === "kilometres") {
    const parts = kilometresParts(amount);
    return `${parts.value} ${parts.unit}`;
  }
  return counted(amount, GOAL_UNIT_NOUNS[unit]);
}

function tolerance(days: number, withUnit: boolean): string {
  if (days === 0) {
    return "";
  }
  return `, give or take ${withUnit ? counted(days, "day") : String(days)}`;
}

function dayOfMonthWords(dayOfMonth: number): string {
  const ordinal = `the ${formatOrdinal(dayOfMonth)}`;
  return dayOfMonth >= LAST_DAY_OF_SHORT_MONTHS
    ? `${ordinal}, or the last day of a shorter month`
    : ordinal;
}

export function formatPlanRhythm(rhythm: PlanRhythmWords): string {
  switch (rhythm.kind) {
    case "weekdays": {
      const days =
        rhythm.weekdays.length === PLAN_WEEKDAY_NAMES.length
          ? "Every day"
          : `Every ${listed(rhythm.weekdays.map(formatPlanWeekday))}`;
      if (rhythm.startTime === null) {
        return days;
      }
      return `${days}, ${
        rhythm.endTime === null
          ? rhythm.startTime
          : formatTimeRange(rhythm.startTime, rhythm.endTime)
      }`;
    }
    case "interval":
      return `Every ${counted(rhythm.every, rhythm.unit === "weeks" ? "week" : "day")}${tolerance(rhythm.toleranceDays, rhythm.unit === "weeks")}`;
    case "monthly":
      return `Every month on ${dayOfMonthWords(rhythm.dayOfMonth)}${tolerance(rhythm.toleranceDays, true)}`;
    case "goal":
      return `${formatPlanAmount(rhythm.amount, rhythm.unit)} a ${rhythm.period}`;
  }
}

export function formatPlanRuleWithNext(
  rhythm: PlanRhythmWords,
  next: Date | null,
): string {
  const rule = formatPlanRhythm(rhythm);
  return next === null ? rule : `${rule}; next on ${formatDate(next)}`;
}

export function formatPlanProgress(
  amount: number,
  target: number,
  unit: PlanGoalUnitName,
): string {
  if (unit === "kilometres") {
    return `${kilometresParts(amount).value} of ${formatPlanAmount(target, unit)}`;
  }
  return `${String(amount)} of ${formatPlanAmount(target, unit)}`;
}

export function formatPlanPercent(percent: number): string {
  return `${String(percent)} %`;
}

export function formatPlanShare(share: number | null): string {
  return share === null ? "–" : formatPlanPercent(Math.round(share * PERCENT));
}

export function formatPlanStreak(current: number): string {
  return current === 0 ? "No streak" : `${String(current)} in a row`;
}

export function formatPlanTarget(targetKm: number): string {
  const parts = kilometresParts(targetKm);
  return `${parts.value} ${parts.unit} or more`;
}

export function formatPlanOverdue(daysOverdue: number): string {
  return `Overdue by ${counted(daysOverdue, "day")}`;
}

export function formatPlanDueSince(daysSince: number): string {
  return `Due since ${counted(daysSince, "day")}`;
}

export function formatPlanDoneOn(date: Date): string {
  return `Done on ${formatDate(date)}`;
}

export function formatPlanPostponedFrom(date: Date): string {
  return `Postponed from ${formatDate(date)}`;
}

export function formatPlanLatest(latest: Date): string {
  return `By ${formatDate(latest)} at the latest`;
}

export function formatPlanOutcomes(counts: PlanOutcomeCounts): string {
  return [
    `${String(counts.done)} done`,
    `${String(counts.declined)} declined`,
    `${String(counts.missed)} missed`,
  ].join(SEPARATOR);
}

export function formatHomeUpkeep(counts: PlanOutcomeCounts): string {
  return `${formatPlanOutcomes(counts)} in 30 days`;
}

export function formatPlansKept(done: number, settled: number): string {
  return `${String(done)} of ${String(settled)} kept`;
}
