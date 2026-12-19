import type { Noun } from "../../language";
import { dateTimeFormats } from "./date-time";
import { ENGLISH, type FormatContext } from "./format-context";
import { formatTimeRange, quantityFormats } from "./quantities";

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

export function planFormats(context: FormatContext) {
  const { tools, words, dates } = context;
  const { formatDate } = dateTimeFormats(context);
  const { formatKilometres, kilometresParts } = quantityFormats(context);
  const PLAN_WEEKDAY_NAMES = dates.weekdaysInFullFromMonday;
  const PLAN_WEEKDAY_INITIALS = dates.weekdaysFromMonday;
  const PLAN_CATEGORY_LABELS: Readonly<Record<PlanCategoryName, string>> =
    words.plans.categories;
  const PLAN_STATE_LABELS: Readonly<Record<PlanStateName, string>> =
    words.plans.states;

  const goalUnitNouns: Readonly<
    Record<Exclude<PlanGoalUnitName, "kilometres">, Noun>
  > = {
    times: words.nouns.time,
    pages: words.nouns.page,
    episodes: words.nouns.episode,
    books: words.nouns.book,
    runs: words.nouns.run,
  };

  function formatPlanWeekday(weekday: number): string {
    return PLAN_WEEKDAY_NAMES[weekday - 1] ?? "";
  }

  function formatPlanAmount(amount: number, unit: PlanGoalUnitName): string {
    if (unit === "kilometres") {
      return formatKilometres(amount);
    }
    return tools.count(amount, goalUnitNouns[unit]);
  }

  function fixedDaysWords(
    weekdays: readonly number[],
    everyWeeks: number,
  ): string {
    const everyDay = weekdays.length === PLAN_WEEKDAY_NAMES.length;
    const days = weekdays.map(formatPlanWeekday);
    if (everyWeeks === 1) {
      return everyDay ? words.plans.everyDay : words.plans.everyWeekdays(days);
    }
    return everyDay
      ? words.plans.everyWeeks(everyWeeks)
      : words.plans.everyWeeksOn(everyWeeks, days);
  }

  function formatPlanPeriod(
    period: PlanGoalPeriodName,
    everyWeeks: number,
  ): string {
    if (period === "month") {
      return words.plans.perMonth;
    }
    return everyWeeks === 1
      ? words.plans.perWeek
      : words.plans.perWeeks(everyWeeks);
  }

  function formatPlanRhythm(rhythm: PlanRhythmWords): string {
    if (rhythm.kind === "frequency") {
      return `${formatPlanAmount(rhythm.amount, rhythm.unit)} ${formatPlanPeriod(rhythm.period, rhythm.everyWeeks)}`;
    }
    const days = fixedDaysWords(rhythm.weekdays, rhythm.everyWeeks);
    const time =
      rhythm.startTime === null
        ? ""
        : words.plans.at(
            rhythm.endTime === null
              ? rhythm.startTime
              : formatTimeRange(rhythm.startTime, rhythm.endTime),
          );
    const end =
      rhythm.endsOn === null
        ? ""
        : words.plans.until(formatDate(new Date(`${rhythm.endsOn}T00:00:00`)));
    return `${days}${time}${end}`;
  }

  function formatRoutineSentence(
    name: string,
    rhythm: PlanRhythmWords,
  ): string {
    const words = formatPlanRhythm(rhythm);
    const rule = `${words.charAt(0).toLowerCase()}${words.slice(1)}`;
    return name.trim() === "" ? rule : `${name.trim()}, ${rule}`;
  }

  function formatPlanProgress(
    amount: number,
    target: number,
    unit: PlanGoalUnitName,
  ): string {
    if (unit === "kilometres") {
      return words.plans.progress(
        kilometresParts(amount).value,
        formatPlanAmount(target, unit),
      );
    }
    return words.plans.progress(
      tools.figure(amount),
      formatPlanAmount(target, unit),
    );
  }

  function formatPlanPercent(percent: number): string {
    return `${tools.figure(percent)}${tools.unitSpace}%`;
  }

  function formatPlanShare(share: number | null): string {
    return share === null
      ? "–"
      : formatPlanPercent(Math.round(share * PERCENT));
  }

  function formatPlanStreak(current: number): string {
    return current === 0 ? words.plans.noStreak : words.plans.inARow(current);
  }

  function formatPlanTarget(targetKm: number): string {
    return words.plans.orMore(formatKilometres(targetKm));
  }

  function formatPlanDoneOn(date: Date): string {
    return words.plans.doneOn(formatDate(date));
  }

  function formatPlanPostponedFrom(date: Date): string {
    return words.plans.postponedFrom(formatDate(date));
  }

  function formatPlanUnit(amount: number, unit: PlanGoalUnitName): string {
    if (unit === "kilometres") {
      return kilometresParts(amount).unit;
    }
    return tools.nounFor(amount, goalUnitNouns[unit]);
  }

  function formatPlanOutcomes(counts: PlanOutcomeCounts): string {
    return [
      words.plans.done(counts.done),
      words.plans.declined(counts.declined),
      words.plans.missed(counts.missed),
    ].join(SEPARATOR);
  }

  function formatHomeUpkeep(counts: PlanOutcomeCounts): string {
    return words.plans.inThirtyDays(formatPlanOutcomes(counts));
  }

  function formatPlansKept(done: number, settled: number): string {
    return words.plans.kept(done, settled);
  }

  return {
    formatPlanWeekday,
    formatPlanAmount,
    formatPlanPeriod,
    formatPlanRhythm,
    formatRoutineSentence,
    formatPlanProgress,
    formatPlanPercent,
    formatPlanShare,
    formatPlanStreak,
    formatPlanTarget,
    formatPlanDoneOn,
    formatPlanPostponedFrom,
    formatPlanUnit,
    formatPlanOutcomes,
    formatHomeUpkeep,
    formatPlansKept,
    PLAN_CATEGORY_LABELS,
    PLAN_STATE_LABELS,
    PLAN_WEEKDAY_INITIALS,
    PLAN_WEEKDAY_NAMES,
  };
}

export const {
  formatPlanWeekday,
  formatPlanAmount,
  formatPlanPeriod,
  formatPlanRhythm,
  formatRoutineSentence,
  formatPlanProgress,
  formatPlanPercent,
  formatPlanShare,
  formatPlanStreak,
  formatPlanTarget,
  formatPlanDoneOn,
  formatPlanPostponedFrom,
  formatPlanUnit,
  formatPlanOutcomes,
  formatHomeUpkeep,
  formatPlansKept,
  PLAN_CATEGORY_LABELS,
  PLAN_STATE_LABELS,
  PLAN_WEEKDAY_INITIALS,
  PLAN_WEEKDAY_NAMES,
} = planFormats(ENGLISH);
