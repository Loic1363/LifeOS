import {
  PLAN_EVERY_WEEKS_MIN,
  PLAN_FIXED_DAYS_EVERY_WEEKS_MAX,
  PLAN_FREQUENCY_EVERY_WEEKS_MAX,
  PLAN_GOAL_AMOUNT_MAX,
  PLAN_GOAL_UNITS_BY_CATEGORY,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_TARGET_KM_MAX,
  PLAN_WEEKDAY_MAX,
  PLAN_WEEKS_COUNTED_IN_A_MONTH,
  type CalendarDateText,
  type NewPlanFields,
  type Plan,
  type PlanCategory,
  type PlanFields,
  type PlanGoalPeriod,
  type PlanGoalUnit,
  type PlanPreset,
  type PlanPreviewFields,
  type PlanRhythm,
} from "@lifeos/contracts";

export const ROUTINE_KINDS = ["weekdays", "frequency"] as const;

export type RoutineKind = (typeof ROUTINE_KINDS)[number];

export interface PlanDraft {
  readonly category: PlanCategory;
  readonly name: string;
  readonly linkId: number | null;
  readonly kind: RoutineKind;
  readonly weekdays: readonly number[];
  readonly fixedEveryWeeks: number;
  readonly startTime: string;
  readonly endTime: string;
  readonly endsOn: string;
  readonly period: PlanGoalPeriod;
  readonly periodWeeks: number;
  readonly goalUnit: PlanGoalUnit;
  readonly amount: string;
  readonly targetKm: string;
}

export type SentPlan =
  | { readonly ok: true; readonly plan: PlanFields }
  | { readonly ok: false; readonly reason: string };

export const NAME_NEEDED = "Give the routine a name.";
export const WEEKDAY_NEEDED = "Choose at least one day.";
export const END_AFTER_START = "The end time must be after the start time.";
export const END_NEEDS_START = "Give a start time before the end time.";
export const END_DATE_PASSED = "The last day cannot be in the past.";
export const AMOUNT_REFUSED = "Give an amount above zero.";
export const DISTANCE_REFUSED = `Give a distance up to ${String(PLAN_TARGET_KM_MAX)} km, with one decimal at most.`;
export const PREVIEW_NAME = "Routine";

const DAYS_PER_WEEK = 7;
const TIMES: PlanGoalUnit = "times";
const WHOLE_NUMBER = /^\d{0,3}$/;
const AMOUNT = /^\d{0,5}([.,]\d?)?$/;
const EVERY_WEEKDAY = Array.from(
  { length: PLAN_WEEKDAY_MAX },
  (_, index) => index + 1,
);

export function timesRefused(most: number): string {
  return `Give a number of times from 1 to ${String(most)}.`;
}

export function unitsOf(category: PlanCategory): readonly PlanGoalUnit[] {
  return PLAN_GOAL_UNITS_BY_CATEGORY[category];
}

export function fixedWeekChoices(): readonly number[] {
  return Array.from(
    { length: PLAN_FIXED_DAYS_EVERY_WEEKS_MAX },
    (_, index) => index + PLAN_EVERY_WEEKS_MIN,
  );
}

export function periodWeekChoices(): readonly number[] {
  return Array.from(
    { length: PLAN_FREQUENCY_EVERY_WEEKS_MAX },
    (_, index) => index + PLAN_EVERY_WEEKS_MIN,
  );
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
  weekday: number | null = null,
): PlanDraft {
  return {
    category,
    name: "",
    linkId: null,
    kind: "weekdays",
    weekdays: weekday === null ? [] : [weekday],
    fixedEveryWeeks: PLAN_EVERY_WEEKS_MIN,
    startTime: "",
    endTime: "",
    endsOn: "",
    period: "week",
    periodWeeks: PLAN_EVERY_WEEKS_MIN,
    goalUnit: TIMES,
    amount: "3",
    targetKm: "",
  };
}

function withRhythm(draft: PlanDraft, rhythm: PlanRhythm): PlanDraft {
  return rhythm.kind === "weekdays"
    ? {
        ...draft,
        kind: "weekdays",
        weekdays: rhythm.weekdays,
        fixedEveryWeeks: rhythm.everyWeeks,
        startTime: rhythm.startTime ?? "",
        endTime: rhythm.endTime ?? "",
        endsOn: rhythm.endsOn ?? "",
      }
    : {
        ...draft,
        kind: "frequency",
        period: rhythm.period,
        periodWeeks: rhythm.everyWeeks,
        goalUnit: rhythm.unit,
        amount: String(rhythm.amount),
      };
}

export function draftOfPreset(preset: PlanPreset): PlanDraft {
  return withRhythm(
    { ...emptyDraft(preset.category), name: preset.name },
    preset.rhythm,
  );
}

export function draftOfPlan(plan: Plan): PlanDraft {
  return withRhythm(
    {
      ...emptyDraft(plan.category),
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
  return {
    ...draft,
    category,
    linkId: null,
    targetKm: "",
    goalUnit: unitsOf(category).includes(draft.goalUnit)
      ? draft.goalUnit
      : TIMES,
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

export function isEveryDay(draft: PlanDraft): boolean {
  return draft.weekdays.length === PLAN_WEEKDAY_MAX;
}

export function withEveryDay(draft: PlanDraft): PlanDraft {
  return { ...draft, weekdays: isEveryDay(draft) ? [] : EVERY_WEEKDAY };
}

export function mostTimesOf(draft: PlanDraft): number {
  return (
    (draft.period === "month"
      ? PLAN_WEEKS_COUNTED_IN_A_MONTH
      : draft.periodWeeks) * DAYS_PER_WEEK
  );
}

export function removesLastWeekday(
  before: PlanDraft,
  after: PlanDraft,
): boolean {
  return before.weekdays.length > 0 && after.weekdays.length === 0;
}

export function reasonShown(reason: string, dayAsked: boolean): string {
  return reason === WEEKDAY_NEEDED && !dayAsked ? "" : reason;
}

function refused(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

type Rhythm =
  | { readonly ok: true; readonly rhythm: PlanRhythm }
  | { readonly ok: false; readonly reason: string };

function fixedDaysOf(draft: PlanDraft, today: CalendarDateText): Rhythm {
  if (draft.weekdays.length === 0) {
    return refused(WEEKDAY_NEEDED);
  }
  if (draft.endTime !== "" && draft.startTime === "") {
    return refused(END_NEEDS_START);
  }
  if (draft.endTime !== "" && draft.endTime <= draft.startTime) {
    return refused(END_AFTER_START);
  }
  if (draft.endsOn !== "" && draft.endsOn < today) {
    return refused(END_DATE_PASSED);
  }
  return {
    ok: true,
    rhythm: {
      kind: "weekdays",
      weekdays: [...draft.weekdays],
      everyWeeks: draft.fixedEveryWeeks,
      startTime: draft.startTime === "" ? null : draft.startTime,
      endTime: draft.endTime === "" ? null : draft.endTime,
      endsOn: draft.endsOn === "" ? null : draft.endsOn,
    },
  };
}

function frequencyOf(draft: PlanDraft): Rhythm {
  const amount = numberOf(draft.amount);
  const whole = amount !== null && Number.isInteger(amount);
  if (draft.goalUnit === TIMES) {
    const most = mostTimesOf(draft);
    if (amount === null || !whole || amount < 1 || amount > most) {
      return refused(timesRefused(most));
    }
  } else if (
    amount === null ||
    amount <= 0 ||
    amount > PLAN_GOAL_AMOUNT_MAX ||
    (draft.goalUnit !== "kilometres" && !whole)
  ) {
    return refused(AMOUNT_REFUSED);
  }
  return {
    ok: true,
    rhythm: {
      kind: "frequency",
      period: draft.period,
      everyWeeks:
        draft.period === "month" ? PLAN_EVERY_WEEKS_MIN : draft.periodWeeks,
      unit: draft.goalUnit,
      amount,
    },
  };
}

export function rhythmOf(draft: PlanDraft, today: CalendarDateText): Rhythm {
  return draft.kind === "weekdays"
    ? fixedDaysOf(draft, today)
    : frequencyOf(draft);
}

export function hasDistance(draft: PlanDraft): boolean {
  return (
    draft.category === "running" &&
    (draft.kind === "weekdays" || draft.goalUnit === TIMES)
  );
}

function fieldsOf(
  draft: PlanDraft,
  today: CalendarDateText,
  name: string,
): SentPlan {
  const rhythm = rhythmOf(draft, today);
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

export function sentPlan(draft: PlanDraft, today: CalendarDateText): SentPlan {
  const name = draft.name.trim();
  return name === "" ? refused(NAME_NEEDED) : fieldsOf(draft, today, name);
}

export function sentNewPlan(
  draft: PlanDraft,
  today: CalendarDateText,
):
  | { readonly ok: true; readonly plan: NewPlanFields }
  | { readonly ok: false; readonly reason: string } {
  const sent = sentPlan(draft, today);
  return sent.ok ? { ok: true, plan: { ...sent.plan, startsOn: null } } : sent;
}

export function previewInputOf(
  draft: PlanDraft,
  today: CalendarDateText,
  planId: number | null,
): PlanPreviewFields | null {
  const fields = fieldsOf(draft, today, PREVIEW_NAME);
  return fields.ok ? { ...fields.plan, link: null, planId } : null;
}
