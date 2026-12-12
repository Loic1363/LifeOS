import { formatDate } from "./date-time";
import { formatTimeRange, kilometresParts } from "./quantities";

export type PlanCategoryName =
  "home" | "gym" | "running" | "reading" | "series" | "other";

export type PlanStateName =
  "planned" | "done" | "declined" | "postponed" | "missed";

export type PlanGoalUnitName =
  "times" | "pages" | "episodes" | "books" | "runs" | "kilometres";

export type PlanGoalPeriodName = "week" | "month";

export type PlanRhythmWords =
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
      readonly period: PlanGoalPeriodName;
      readonly everyWeeks: number;
      readonly unit: PlanGoalUnitName;
      readonly amount: number;
    };

export interface PlanOutcomeCounts {
  readonly done: number;
  readonly declined: number;
  readonly missed: number;
}

const SEPARATOR = " · ";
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
    other: "Other",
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
  times: "time",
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

function fixedDaysWords(
  weekdays: readonly number[],
  everyWeeks: number,
): string {
  const everyDay = weekdays.length === PLAN_WEEKDAY_NAMES.length;
  const days = listed(weekdays.map(formatPlanWeekday));
  if (everyWeeks === 1) {
    return everyDay ? "Every day" : `Every ${days}`;
  }
  const weeks = `Every ${String(everyWeeks)} weeks`;
  return everyDay ? `${weeks}, every day` : `${weeks} on ${days}`;
}

export function formatPlanPeriod(
  period: PlanGoalPeriodName,
  everyWeeks: number,
): string {
  if (period === "month") {
    return "a month";
  }
  return everyWeeks === 1 ? "a week" : `every ${String(everyWeeks)} weeks`;
}

export function formatPlanRhythm(rhythm: PlanRhythmWords): string {
  if (rhythm.kind === "frequency") {
    return `${formatPlanAmount(rhythm.amount, rhythm.unit)} ${formatPlanPeriod(rhythm.period, rhythm.everyWeeks)}`;
  }
  const days = fixedDaysWords(rhythm.weekdays, rhythm.everyWeeks);
  const time =
    rhythm.startTime === null
      ? ""
      : ` at ${
          rhythm.endTime === null
            ? rhythm.startTime
            : formatTimeRange(rhythm.startTime, rhythm.endTime)
        }`;
  const end =
    rhythm.endsOn === null
      ? ""
      : `, until ${formatDate(new Date(`${rhythm.endsOn}T00:00:00`))}`;
  return `${days}${time}${end}`;
}

export function formatRoutineSentence(
  name: string,
  rhythm: PlanRhythmWords,
): string {
  const words = formatPlanRhythm(rhythm);
  const rule = `${words.charAt(0).toLowerCase()}${words.slice(1)}`;
  return name.trim() === "" ? rule : `${name.trim()}, ${rule}`;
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

export function formatPlanDoneOn(date: Date): string {
  return `Done on ${formatDate(date)}`;
}

export function formatPlanPostponedFrom(date: Date): string {
  return `Postponed from ${formatDate(date)}`;
}

export function formatPlanUnit(amount: number, unit: PlanGoalUnitName): string {
  if (unit === "kilometres") {
    return kilometresParts(amount).unit;
  }
  const noun = GOAL_UNIT_NOUNS[unit];
  return amount === 1 ? noun : `${noun}s`;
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
