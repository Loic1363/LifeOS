import {
  PLAN_CATEGORIES,
  type CalendarDateText,
  type Plan,
  type PlanCategory,
  type PlanOccurrence,
  type PlanRecentOccurrence,
} from "@lifeos/contracts";
import { daysBetween, toLocalDate } from "../../data";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_STATE_LABELS,
  formatDate,
  formatPlanRhythm,
  formatPlanStreak,
  formatPlanTarget,
} from "../../style";
import type { MarkerArea, StateMarksItem } from "../../ui";
import {
  PLAN_TONES,
  goalTextOf,
  isOpen,
  overdueTextOf,
  timeTextOf,
} from "./occurrence-view";

export interface PlanRowView {
  readonly plan: Plan;
  readonly tone: MarkerArea;
  readonly rule: string;
  readonly next: string;
  readonly flagged: boolean;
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
  "No plan yet. A plan is something you want to do again and again: a home task, a gym session, a run, pages to read.";

const SEPARATOR = " · ";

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
  const overdue = overdueTextOf(occurrence, today);
  if (overdue !== null) {
    return overdue;
  }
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
  if (plan.current !== null) {
    const period =
      plan.current.goal?.period === "month" ? "This month" : "This week";
    return `${period}: ${goalTextOf(plan.current) ?? ""}`;
  }
  return plan.next === null ? NOTHING_PLANNED : scheduledNext(plan.next, today);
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
  const shown = plan.current ?? plan.next;
  const goal = plan.current?.goal ?? null;
  return {
    plan,
    tone: PLAN_TONES[plan.category],
    rule: ruleOf(plan),
    next: nextOf(plan, today),
    flagged: plan.next?.overdueSince != null,
    streak: formatPlanStreak(plan.streak.current),
    progress:
      goal === null || goal.target === 0
        ? null
        : Math.min(1, goal.amount / goal.target),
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
      (plan.next.shownOn === today || plan.next.overdueSince !== null),
  ).length;
  const counted = `${String(active.length)} active ${active.length === 1 ? "plan" : "plans"}`;
  return dueToday === 0
    ? `${counted}${SEPARATOR}nothing due today`
    : `${counted}${SEPARATOR}${String(dueToday)} due today`;
}
