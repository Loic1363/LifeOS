import {
  type CalendarDate,
  compareCalendarDates,
  previousDay,
} from "../calendar/calendar-date.js";
import { roundTo } from "../numbers/rounding.js";
import {
  IssueCollector,
  type Validated,
  invalid,
} from "../validation/issue.js";
import {
  KILOMETRE_DECIMALS,
  KILOMETRE_STEP,
  PLAN_CATEGORIES,
  type PlanCategory,
  type PlanRhythm,
  type RhythmDraft,
  TIMES_UNIT,
  createRhythm,
  isPlanCategory,
} from "./plan-rhythm.js";

export const PLAN_NAME_MIN_LENGTH = 1;
export const PLAN_NAME_MAX_LENGTH = 60;
export const TARGET_KM_MAX = 1000;

export const PLAN_LINK_KINDS = ["routine", "series", "book"] as const;

export type PlanLinkKind = (typeof PLAN_LINK_KINDS)[number];

export interface PlanLink {
  readonly kind: PlanLinkKind;
  readonly id: number;
}

export const LINK_KIND_BY_CATEGORY: Readonly<
  Record<PlanCategory, PlanLinkKind | null>
> = {
  home: null,
  gym: "routine",
  running: null,
  reading: "book",
  series: "series",
  other: null,
};

export const PLAN_STATUSES = ["active", "paused", "archived"] as const;

export type PlanStatus = (typeof PLAN_STATUSES)[number];

export interface PlanDetails {
  readonly category: PlanCategory;
  readonly name: string;
  readonly link: PlanLink | null;
  readonly rhythm: PlanRhythm;
  readonly targetKm: number | null;
}

export interface PlanLifetime {
  readonly activeFrom: CalendarDate;
  readonly pausedOn: CalendarDate | null;
  readonly archivedOn: CalendarDate | null;
}

export interface Plan extends PlanDetails, PlanLifetime {
  readonly id: number;
}

export interface PlanDraft {
  readonly category: string;
  readonly name: string;
  readonly link: { readonly kind: string; readonly id: number } | null;
  readonly rhythm: RhythmDraft;
  readonly targetKm: number | null;
}

function linkOf(
  draft: PlanDraft,
  category: PlanCategory,
  collector: IssueCollector,
): PlanLink | null {
  if (draft.link === null) {
    return null;
  }
  const expected = LINK_KIND_BY_CATEGORY[category];
  if (expected === null || draft.link.kind !== expected) {
    collector.add(
      ["link", "kind"],
      expected === null
        ? `a ${category} plan has no link`
        : `must be ${expected} for a ${category} plan`,
    );
    return null;
  }
  if (!Number.isInteger(draft.link.id) || draft.link.id < 1) {
    collector.add(["link", "id"], "must be a positive whole number");
    return null;
  }
  return { kind: expected, id: draft.link.id };
}

export function validatedRunByRun(rhythm: PlanRhythm): boolean {
  return rhythm.kind === "weekdays" || rhythm.unit === TIMES_UNIT;
}

function targetKmOf(
  draft: PlanDraft,
  category: PlanCategory,
  rhythm: PlanRhythm,
  collector: IssueCollector,
): number | null {
  if (draft.targetKm === null) {
    return null;
  }
  if (category !== "running" || !validatedRunByRun(rhythm)) {
    collector.add(
      ["targetKm"],
      "only a running plan counted run by run has a distance",
    );
    return null;
  }
  if (
    draft.targetKm < KILOMETRE_STEP ||
    draft.targetKm > TARGET_KM_MAX ||
    roundTo(draft.targetKm, KILOMETRE_DECIMALS) !== draft.targetKm
  ) {
    collector.add(
      ["targetKm"],
      `must be between ${String(KILOMETRE_STEP)} and ${String(TARGET_KM_MAX)}, with one decimal at most`,
    );
    return null;
  }
  return draft.targetKm;
}

export function createPlanDetails(draft: PlanDraft): Validated<PlanDetails> {
  const collector = new IssueCollector();
  const name = draft.name.trim();
  if (
    name.length < PLAN_NAME_MIN_LENGTH ||
    name.length > PLAN_NAME_MAX_LENGTH
  ) {
    collector.add(
      ["name"],
      `must be between ${String(PLAN_NAME_MIN_LENGTH)} and ${String(PLAN_NAME_MAX_LENGTH)} characters`,
    );
  }
  if (!isPlanCategory(draft.category)) {
    collector.add(["category"], `must be one of ${PLAN_CATEGORIES.join(", ")}`);
    return invalid(collector.issues);
  }
  const category = draft.category;
  const link = linkOf(draft, category, collector);
  const rhythm = createRhythm(draft.rhythm, category);
  if (!rhythm.ok) {
    return invalid([...collector.issues, ...rhythm.issues]);
  }
  const targetKm = targetKmOf(draft, category, rhythm.value, collector);
  return collector.result(() => ({
    category,
    name,
    link,
    rhythm: rhythm.value,
    targetKm,
  }));
}

export function statusOf(plan: PlanLifetime): PlanStatus {
  if (plan.archivedOn !== null) {
    return "archived";
  }
  return plan.pausedOn === null ? "active" : "paused";
}

function earlierOf(
  left: CalendarDate | null,
  right: CalendarDate | null,
): CalendarDate | null {
  if (left === null || right === null) {
    return left ?? right;
  }
  return compareCalendarDates(left, right) <= 0 ? left : right;
}

export function stoppedOn(plan: PlanLifetime): CalendarDate | null {
  return earlierOf(plan.pausedOn, plan.archivedOn);
}

export function lastActiveDay(
  plan: PlanLifetime & Pick<PlanDetails, "rhythm">,
): CalendarDate | null {
  const stop = stoppedOn(plan);
  return earlierOf(
    stop === null ? null : previousDay(stop),
    plan.rhythm.kind === "weekdays" ? plan.rhythm.endsOn : null,
  );
}

export function hasEnded(
  plan: Pick<PlanDetails, "rhythm">,
  today: CalendarDate,
): boolean {
  return (
    plan.rhythm.kind === "weekdays" &&
    plan.rhythm.endsOn !== null &&
    compareCalendarDates(plan.rhythm.endsOn, today) < 0
  );
}
