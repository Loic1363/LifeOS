import {
  PLAN_CATEGORIES,
  type CalendarDateText,
  type Plan,
  type PlanCategory,
  type PlanOccurrence,
  type PlanPeriod,
  type PlanRecentOccurrence,
} from "@lifeos/contracts";
import {
  addDays,
  daysBetween,
  monthEndOf,
  monthStartOf,
  toLocalDate,
  weekStartOf,
} from "../../data";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_STATE_LABELS,
  formatDate,
  formatPlanPercent,
  formatPlanProgress,
  formatPlanRhythm,
  formatPlanStreak,
  formatPlanTarget,
} from "../../style";
import type { MarkerArea, StateMarksItem } from "../../ui";
import { PLAN_TONES, isOpen, timeTextOf } from "./occurrence-view";

export interface PlanRowView {
  readonly plan: Plan;
  readonly tone: MarkerArea;
  readonly rule: string;
  readonly next: string;
  readonly streak: string;
  readonly progress: number | null;
  readonly recent: readonly StateMarksItem[];
  readonly actionable: PlanOccurrence | null;
}

export interface PlanGroupView {
  readonly category: PlanCategory;
  readonly label: string;
  readonly tone: MarkerArea;
  readonly rows: readonly PlanRowView[];
}

export const NOTHING_PLANNED = "Nothing planned";
export const NO_PLAN_YET =
  "No routine yet. A routine is something you do again and again: on fixed days, or a number of times in a week or a month.";
export const THIS_WEEK = "This week";
export const THIS_MONTH = "This month";

const SEPARATOR = " · ";
const TIMES = "times";
const LAST_DAY_OF_A_WEEK = 6;

export function periodWords(
  period: Pick<PlanPeriod, "from" | "to">,
  today: CalendarDateText,
): string {
  const holdsToday = period.from <= today && today <= period.to;
  if (
    holdsToday &&
    period.to === addDays(weekStartOf(today), LAST_DAY_OF_A_WEEK) &&
    period.from >= weekStartOf(today)
  ) {
    return THIS_WEEK;
  }
  if (
    holdsToday &&
    period.to === monthEndOf(today) &&
    period.from >= monthStartOf(today)
  ) {
    return THIS_MONTH;
  }
  return `Until ${formatDate(toLocalDate(period.to))}`;
}

export function periodProgress(period: PlanPeriod): string {
  const progress = formatPlanProgress(
    period.amount,
    period.target,
    period.unit,
  );
  return period.unit === TIMES
    ? progress
    : `${progress}${SEPARATOR}${formatPlanPercent(period.percent)}`;
}

function dayWords(
  day: CalendarDateText,
  today: CalendarDateText,
  relativeWords: readonly [string, string] = ["Today", "Tomorrow"],
): string {
  const distance = daysBetween(today, day);
  return distance === 0 || distance === 1
    ? relativeWords[distance]
    : formatDate(toLocalDate(day));
}

export function ruleOf(plan: Plan): string {
  const parts = [
    formatPlanRhythm(plan.rhythm),
    ...(plan.targetKm === null ? [] : [formatPlanTarget(plan.targetKm)]),
    ...(plan.linkName === null ? [] : [plan.linkName]),
  ];
  return parts.join(SEPARATOR);
}

function scheduledNext(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
): string {
  const time = timeTextOf(occurrence);
  const postponed = occurrence.state === "postponed";
  const day = postponed
    ? dayWords(occurrence.plannedOn, today, ["today", "tomorrow"])
    : dayWords(occurrence.plannedOn, today);
  const words = time === null ? day : `${day}${SEPARATOR}${time}`;
  return postponed ? `Postponed to ${words}` : words;
}

export function nextOf(plan: Plan, today: CalendarDateText): string {
  if (plan.status === "paused" && plan.pausedOn !== null) {
    return `Paused since ${formatDate(toLocalDate(plan.pausedOn))}`;
  }
  if (plan.period !== null) {
    return `${periodWords(plan.period, today)}: ${periodProgress(plan.period)}`;
  }
  return plan.next === null || plan.next.onAnyDay || plan.next.goal !== null
    ? NOTHING_PLANNED
    : scheduledNext(plan.next, today);
}

function recentItem(occurrence: PlanRecentOccurrence): StateMarksItem {
  const day = formatDate(toLocalDate(occurrence.shownOn));
  const state = PLAN_STATE_LABELS[occurrence.state];
  return {
    key: occurrence.dueOn,
    state: occurrence.state,
    label: occurrence.postponed
      ? `${state} on ${day}, after a postponement`
      : `${state} on ${day}`,
  };
}

export function planRow(plan: Plan, today: CalendarDateText): PlanRowView {
  const { period } = plan;
  const shown = period === null ? plan.next : period.toActOn;
  return {
    plan,
    tone: PLAN_TONES[plan.category],
    rule: ruleOf(plan),
    next: nextOf(plan, today),
    streak: formatPlanStreak(plan.streak.current),
    progress:
      period === null || period.target === 0
        ? null
        : Math.min(1, period.amount / period.target),
    recent: plan.recent.map(recentItem),
    actionable:
      plan.status === "active" && shown !== null && isOpen(shown)
        ? shown
        : null,
  };
}

export function planGroups(
  plans: readonly Plan[],
  today: CalendarDateText,
): readonly PlanGroupView[] {
  return PLAN_CATEGORIES.flatMap((category) => {
    const rows = plans
      .filter(
        (plan) => plan.category === category && plan.status !== "archived",
      )
      .map((plan) => planRow(plan, today));
    return rows.length === 0
      ? []
      : [
          {
            category,
            label: PLAN_CATEGORY_LABELS[category],
            tone: PLAN_TONES[category],
            rows,
          },
        ];
  });
}

export function archivedPlans(plans: readonly Plan[]): readonly Plan[] {
  return plans.filter((plan) => plan.status === "archived");
}

export function archivedLine(plan: Plan): string {
  const since =
    plan.archivedOn === null
      ? ""
      : `${SEPARATOR}deleted on ${formatDate(toLocalDate(plan.archivedOn))}`;
  return `${formatPlanRhythm(plan.rhythm)}${since}`;
}

export function plansSummary(
  plans: readonly Plan[],
  today: CalendarDateText,
): string {
  const active = plans.filter((plan) => plan.status === "active");
  const dueToday = active.filter(
    (plan) =>
      plan.next !== null &&
      plan.next.goal === null &&
      !plan.next.onAnyDay &&
      plan.next.shownOn === today,
  ).length;
  const counted = `${String(active.length)} active ${active.length === 1 ? "routine" : "routines"}`;
  return dueToday === 0
    ? `${counted}${SEPARATOR}nothing due today`
    : `${counted}${SEPARATOR}${String(dueToday)} due today`;
}
