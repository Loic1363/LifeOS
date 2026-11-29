import type {
  CalendarDateText,
  PlanCategory,
  PlanOccurrence,
} from "@lifeos/contracts";
import { addDays, daysBetween, toLocalDate } from "../../data";
import {
  PLAN_STATE_LABELS,
  formatPlanDoneOn,
  formatPlanDueSince,
  formatPlanOverdue,
  formatPlanPercent,
  formatPlanPostponedFrom,
  formatPlanProgress,
  formatPlanTarget,
  formatPlanLatest,
  formatTimeRange,
} from "../../style";
import type { CalendarMark, MarkedState, MarkerArea } from "../../ui";

export const PLAN_TONES: Readonly<Record<PlanCategory, MarkerArea>> = {
  home: "home",
  gym: "gym",
  running: "activity",
  reading: "learning",
  series: "learning",
};

export const ALL_DAY = "Any time of the day";

const SEPARATOR = " · ";

export function toneOf(occurrence: PlanOccurrence): MarkerArea {
  return PLAN_TONES[occurrence.category];
}

export function markOf(occurrence: PlanOccurrence): CalendarMark | undefined {
  return occurrence.state === "planned" ? undefined : occurrence.state;
}

export function stateOf(occurrence: PlanOccurrence): MarkedState {
  return occurrence.state;
}

export function isOpen(occurrence: PlanOccurrence): boolean {
  return (
    (occurrence.state === "planned" || occurrence.state === "postponed") &&
    occurrence.actions.length > 0
  );
}

export function startsToday(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
): boolean {
  return (
    occurrence.routineId !== null &&
    occurrence.shownOn === today &&
    (occurrence.state === "planned" || occurrence.state === "postponed")
  );
}

export function stateLabelOf(occurrence: PlanOccurrence): string {
  const label = PLAN_STATE_LABELS[occurrence.state];
  if (occurrence.state === "done" && occurrence.doneOn !== null) {
    return formatPlanDoneOn(toLocalDate(occurrence.doneOn));
  }
  if (
    occurrence.state === "postponed" &&
    occurrence.postponedFrom !== null &&
    occurrence.postponedFrom < occurrence.plannedOn
  ) {
    return formatPlanPostponedFrom(toLocalDate(occurrence.postponedFrom));
  }
  return label;
}

export function timeTextOf(occurrence: PlanOccurrence): string | null {
  if (occurrence.startTime === null) {
    return null;
  }
  return occurrence.endTime === null
    ? occurrence.startTime
    : formatTimeRange(occurrence.startTime, occurrence.endTime);
}

export function goalTextOf(occurrence: PlanOccurrence): string | null {
  const { goal } = occurrence;
  return goal === null
    ? null
    : `${formatPlanProgress(goal.amount, goal.target, goal.unit)}${SEPARATOR}${formatPlanPercent(goal.percent)}`;
}

export function overdueTextOf(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
): string | null {
  if (occurrence.overdueSince === null) {
    return null;
  }
  const days = daysBetween(occurrence.overdueSince, today);
  return occurrence.dueOn < today
    ? formatPlanDueSince(Math.max(1, days))
    : formatPlanOverdue(Math.max(1, days + 1));
}

function hasWindow(occurrence: PlanOccurrence): boolean {
  return (
    occurrence.goal === null &&
    occurrence.state === "planned" &&
    occurrence.overdueSince === null &&
    occurrence.windowEnd !== occurrence.plannedOn
  );
}

export function whenTextOf(occurrence: PlanOccurrence): string {
  return (
    goalTextOf(occurrence) ??
    timeTextOf(occurrence) ??
    (occurrence.targetKm === null
      ? ALL_DAY
      : formatPlanTarget(occurrence.targetKm))
  );
}

export function lineValueOf(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
): string {
  return overdueTextOf(occurrence, today) ?? whenTextOf(occurrence);
}

export function lineContextOf(occurrence: PlanOccurrence): string | undefined {
  const parts = [
    ...(occurrence.state === "planned" ? [] : [stateLabelOf(occurrence)]),
    ...(occurrence.targetKm !== null && occurrence.startTime !== null
      ? [formatPlanTarget(occurrence.targetKm)]
      : []),
    ...(hasWindow(occurrence)
      ? [formatPlanLatest(toLocalDate(occurrence.windowEnd))]
      : []),
  ];
  return parts.length === 0 ? undefined : parts.join(SEPARATOR);
}

export function calendarTitleOf(occurrence: PlanOccurrence): string {
  return occurrence.goal === null
    ? occurrence.title
    : `${occurrence.title}${SEPARATOR}${formatPlanPercent(occurrence.goal.percent)}`;
}

export function detailLinesOf(occurrence: PlanOccurrence): readonly string[] {
  return [
    ...(occurrence.goal === null ? [] : [goalTextOf(occurrence) ?? ""]),
    ...(occurrence.targetKm === null
      ? []
      : [formatPlanTarget(occurrence.targetKm)]),
    ...(hasWindow(occurrence)
      ? [formatPlanLatest(toLocalDate(occurrence.windowEnd))]
      : []),
  ];
}

export function defaultDoneOn(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
): CalendarDateText | null {
  const within = occurrence.doneWithin;
  if (within === null) {
    return null;
  }
  return today >= within.from && today <= within.to ? today : within.to;
}

export function defaultPostponeTo(
  occurrence: PlanOccurrence,
): CalendarDateText | null {
  const within = occurrence.postponeWithin;
  if (within === null) {
    return null;
  }
  const current =
    occurrence.overdueSince === null && occurrence.plannedOn > within.from
      ? occurrence.plannedOn
      : within.from;
  const dayAfter = addDays(current, 1);
  return dayAfter <= within.to ? dayAfter : within.from;
}
