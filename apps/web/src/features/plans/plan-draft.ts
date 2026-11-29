import {
  PLAN_DAY_OF_MONTH_MAX,
  PLAN_GOAL_AMOUNT_MAX,
  PLAN_GOAL_UNITS_BY_CATEGORY,
  PLAN_INTERVAL_DAYS_MAX,
  PLAN_INTERVAL_DAYS_MIN,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_MONTHLY_TOLERANCE_DAYS_MAX,
  PLAN_TARGET_KM_MAX,
  type CalendarDateText,
  type NewPlanFields,
  type Plan,
  type PlanCategory,
  type PlanFields,
  type PlanGoalPeriod,
  type PlanGoalUnit,
  type PlanIntervalUnit,
  type PlanPreset,
  type PlanRhythm,
} from "@lifeos/contracts";
import { addDays, toLocalDate } from "../../data";

export const SHAPE_KINDS = ["weekdays", "interval", "monthly", "goal"] as const;

export type ShapeKind = (typeof SHAPE_KINDS)[number];

export interface PlanDraft {
  readonly category: PlanCategory;
  readonly name: string;
  readonly linkId: number | null;
  readonly kind: ShapeKind;
  readonly weekdays: readonly number[];
  readonly startTime: string;
  readonly endTime: string;
  readonly every: string;
  readonly unit: PlanIntervalUnit;
  readonly toleranceDays: string;
  readonly dayOfMonth: string;
  readonly period: PlanGoalPeriod;
  readonly goalUnit: PlanGoalUnit;
  readonly amount: string;
  readonly targetKm: string;
  readonly startsOn: CalendarDateText;
}

export type SentPlan =
  | { readonly ok: true; readonly plan: PlanFields }
  | { readonly ok: false; readonly reason: string };

export const NAME_NEEDED = "Give the plan a name.";
export const WEEKDAY_NEEDED = "Choose at least one weekday.";
export const END_AFTER_START = "The end time must be after the start time.";
export const END_NEEDS_START = "Give a start time before the end time.";
export const INTERVAL_REFUSED = `Repeat every ${String(PLAN_INTERVAL_DAYS_MIN)} to ${String(PLAN_INTERVAL_DAYS_MAX)} days.`;
export const TOLERANCE_REFUSED =
  "The tolerance must stay below half the days between two occurrences.";
export const DAY_OF_MONTH_REFUSED = `Choose a day of the month from 1 to ${String(PLAN_DAY_OF_MONTH_MAX)}.`;
export const MONTHLY_TOLERANCE_REFUSED = `Give or take ${String(PLAN_MONTHLY_TOLERANCE_DAYS_MAX)} days at most.`;
export const AMOUNT_REFUSED = "Give an amount above zero.";
export const DISTANCE_REFUSED = `Give a distance up to ${String(PLAN_TARGET_KM_MAX)} km, with one decimal at most.`;

const DAYS_PER_WEEK = 7;
const WHOLE_NUMBER = /^\d{0,3}$/;
const AMOUNT = /^\d{0,5}([.,]\d?)?$/;

export function shapesOf(category: PlanCategory): readonly ShapeKind[] {
  const scheduled: readonly ShapeKind[] =
    category === "reading" || category === "series"
      ? []
      : ["weekdays", "interval", "monthly"];
  return PLAN_GOAL_UNITS_BY_CATEGORY[category].length > 0
    ? [...scheduled, "goal"]
    : scheduled;
}

export function goalUnitsOf(category: PlanCategory): readonly PlanGoalUnit[] {
  return PLAN_GOAL_UNITS_BY_CATEGORY[category];
}

export function isCountText(text: string): boolean {
  return WHOLE_NUMBER.test(text);
}

export function isAmountText(text: string): boolean {
  return AMOUNT.test(text);
}

function numberOf(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  return trimmed === "" || Number.isNaN(Number(trimmed))
    ? null
    : Number(trimmed);
}

export function emptyDraft(
  category: PlanCategory,
  today: CalendarDateText,
): PlanDraft {
  const [kind = "weekdays"] = shapesOf(category);
  const [goalUnit = "pages"] = goalUnitsOf(category);
  return {
    category,
    name: "",
    linkId: null,
    kind,
    weekdays: [],
    startTime: "",
    endTime: "",
    every: "10",
    unit: "days",
    toleranceDays: "3",
    dayOfMonth: "1",
    period: "week",
    goalUnit,
    amount: "",
    targetKm: "",
    startsOn: today,
  };
}

function withRhythm(draft: PlanDraft, rhythm: PlanRhythm): PlanDraft {
  switch (rhythm.kind) {
    case "weekdays":
      return {
        ...draft,
        kind: "weekdays",
        weekdays: rhythm.weekdays,
        startTime: rhythm.startTime ?? "",
        endTime: rhythm.endTime ?? "",
      };
    case "interval":
      return {
        ...draft,
        kind: "interval",
        every: String(rhythm.every),
        unit: rhythm.unit,
        toleranceDays: String(rhythm.toleranceDays),
      };
    case "monthly":
      return {
        ...draft,
        kind: "monthly",
        dayOfMonth: String(rhythm.dayOfMonth),
        toleranceDays: String(rhythm.toleranceDays),
      };
    case "goal":
      return {
        ...draft,
        kind: "goal",
        period: rhythm.period,
        goalUnit: rhythm.unit,
        amount: String(rhythm.amount),
      };
  }
}

export function draftOfPreset(
  preset: PlanPreset,
  today: CalendarDateText,
): PlanDraft {
  return withRhythm(
    { ...emptyDraft(preset.category, today), name: preset.name },
    preset.rhythm,
  );
}

export function draftOfPlan(plan: Plan, today: CalendarDateText): PlanDraft {
  return withRhythm(
    {
      ...emptyDraft(plan.category, today),
      name: plan.name,
      linkId: plan.link?.id ?? null,
      targetKm: plan.targetKm === null ? "" : String(plan.targetKm),
    },
    plan.rhythm,
  );
}

export function withCategory(
  draft: PlanDraft,
  category: PlanCategory,
): PlanDraft {
  const fresh = emptyDraft(category, draft.startsOn);
  return {
    ...draft,
    category,
    linkId: null,
    targetKm: "",
    kind: shapesOf(category).includes(draft.kind) ? draft.kind : fresh.kind,
    goalUnit: goalUnitsOf(category).includes(draft.goalUnit)
      ? draft.goalUnit
      : fresh.goalUnit,
  };
}

export function withWeekdayToggled(
  draft: PlanDraft,
  weekday: number,
): PlanDraft {
  const weekdays = draft.weekdays.includes(weekday)
    ? draft.weekdays.filter((day) => day !== weekday)
    : [...draft.weekdays, weekday].sort((left, right) => left - right);
  return { ...draft, weekdays };
}

function refused(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

type Rhythm =
  | { readonly ok: true; readonly rhythm: PlanRhythm }
  | { readonly ok: false; readonly reason: string };

export function rhythmOf(draft: PlanDraft): Rhythm {
  const tolerance = numberOf(draft.toleranceDays) ?? 0;
  switch (draft.kind) {
    case "weekdays": {
      if (draft.weekdays.length === 0) {
        return refused(WEEKDAY_NEEDED);
      }
      if (draft.endTime !== "" && draft.startTime === "") {
        return refused(END_NEEDS_START);
      }
      if (draft.endTime !== "" && draft.endTime <= draft.startTime) {
        return refused(END_AFTER_START);
      }
      return {
        ok: true,
        rhythm: {
          kind: "weekdays",
          weekdays: [...draft.weekdays],
          startTime: draft.startTime === "" ? null : draft.startTime,
          endTime: draft.endTime === "" ? null : draft.endTime,
        },
      };
    }
    case "interval": {
      const every = numberOf(draft.every);
      const days = (every ?? 0) * (draft.unit === "weeks" ? DAYS_PER_WEEK : 1);
      if (
        every === null ||
        !Number.isInteger(every) ||
        days < PLAN_INTERVAL_DAYS_MIN ||
        days > PLAN_INTERVAL_DAYS_MAX
      ) {
        return refused(INTERVAL_REFUSED);
      }
      if (
        !Number.isInteger(tolerance) ||
        tolerance > Math.floor((days - 1) / 2)
      ) {
        return refused(TOLERANCE_REFUSED);
      }
      return {
        ok: true,
        rhythm: {
          kind: "interval",
          every,
          unit: draft.unit,
          toleranceDays: tolerance,
        },
      };
    }
    case "monthly": {
      const dayOfMonth = numberOf(draft.dayOfMonth);
      if (
        dayOfMonth === null ||
        !Number.isInteger(dayOfMonth) ||
        dayOfMonth < 1 ||
        dayOfMonth > PLAN_DAY_OF_MONTH_MAX
      ) {
        return refused(DAY_OF_MONTH_REFUSED);
      }
      if (
        !Number.isInteger(tolerance) ||
        tolerance > PLAN_MONTHLY_TOLERANCE_DAYS_MAX
      ) {
        return refused(MONTHLY_TOLERANCE_REFUSED);
      }
      return {
        ok: true,
        rhythm: { kind: "monthly", dayOfMonth, toleranceDays: tolerance },
      };
    }
    case "goal": {
      const amount = numberOf(draft.amount);
      if (
        amount === null ||
        amount <= 0 ||
        amount > PLAN_GOAL_AMOUNT_MAX ||
        (draft.goalUnit !== "kilometres" && !Number.isInteger(amount))
      ) {
        return refused(AMOUNT_REFUSED);
      }
      return {
        ok: true,
        rhythm: {
          kind: "goal",
          period: draft.period,
          unit: draft.goalUnit,
          amount,
        },
      };
    }
  }
}

export function hasDistance(draft: PlanDraft): boolean {
  return draft.category === "running" && draft.kind !== "goal";
}

export function sentPlan(draft: PlanDraft): SentPlan {
  const name = draft.name.trim();
  if (name === "") {
    return refused(NAME_NEEDED);
  }
  const rhythm = rhythmOf(draft);
  if (!rhythm.ok) {
    return rhythm;
  }
  const targetKm = hasDistance(draft) ? numberOf(draft.targetKm) : null;
  if (targetKm !== null && (targetKm <= 0 || targetKm > PLAN_TARGET_KM_MAX)) {
    return refused(DISTANCE_REFUSED);
  }
  const linkKind = PLAN_LINK_KIND_BY_CATEGORY[draft.category];
  return {
    ok: true,
    plan: {
      category: draft.category,
      name,
      link:
        linkKind === null || draft.linkId === null
          ? null
          : { kind: linkKind, id: draft.linkId },
      rhythm: rhythm.rhythm,
      targetKm,
    },
  };
}

export function sentNewPlan(
  draft: PlanDraft,
  today: CalendarDateText,
):
  | { readonly ok: true; readonly plan: NewPlanFields }
  | { readonly ok: false; readonly reason: string } {
  const sent = sentPlan(draft);
  return sent.ok
    ? {
        ok: true,
        plan: {
          ...sent.plan,
          startsOn:
            startsLater(draft) && draft.startsOn > today
              ? draft.startsOn
              : null,
        },
      }
    : sent;
}

export function startsLater(draft: PlanDraft): boolean {
  return draft.kind === "interval";
}

function isoWeekdayOf(day: CalendarDateText): number {
  const weekday = toLocalDate(day).getDay();
  return weekday === 0 ? DAYS_PER_WEEK : weekday;
}

function dayOfMonthIn(day: CalendarDateText, dayOfMonth: number): string {
  const date = toLocalDate(day);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const chosen = Math.min(dayOfMonth, lastDay.getDate());
  return `${day.slice(0, "YYYY-MM-".length)}${String(chosen).padStart(2, "0")}`;
}

function firstOfNextMonth(day: CalendarDateText): CalendarDateText {
  const date = toLocalDate(day);
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return `${String(next.getFullYear())}-${String(next.getMonth() + 1).padStart(2, "0")}-01`;
}

export function firstOccurrenceOf(
  draft: PlanDraft,
  today: CalendarDateText,
): CalendarDateText | null {
  const rhythm = rhythmOf(draft);
  if (!rhythm.ok) {
    return null;
  }
  switch (rhythm.rhythm.kind) {
    case "weekdays": {
      const { weekdays } = rhythm.rhythm;
      return (
        Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
          addDays(today, index),
        ).find((day) => weekdays.includes(isoWeekdayOf(day))) ?? null
      );
    }
    case "interval":
      return draft.startsOn > today ? draft.startsOn : today;
    case "monthly": {
      const thisMonth = dayOfMonthIn(today, rhythm.rhythm.dayOfMonth);
      return thisMonth >= today
        ? thisMonth
        : dayOfMonthIn(firstOfNextMonth(today), rhythm.rhythm.dayOfMonth);
    }
    case "goal":
      return null;
  }
}
