import type {
  CalendarDateText,
  PlanCategory,
  PlanOccurrence,
} from "@lifeos/contracts";
import { addDays, toLocalDate } from "../../data";
import { formatTimeRange, type Wording } from "../../style";
import type { CalendarMark, MarkedState, MarkerArea } from "../../ui";

export const PLAN_TONES: Readonly<Record<PlanCategory, MarkerArea>> = {
  home: "home",
  gym: "gym",
  running: "activity",
  reading: "learning",
  series: "learning",
  other: "neutral",
};

export function anyDayUntil(
  lastDay: CalendarDateText,
  wording: Wording,
): string {
  const { formatDate } = wording.formats;
  const words = wording.messages.routines;
  return words.anyDayUntil(formatDate(toLocalDate(lastDay)));
}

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

export function stateLabelOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): string {
  const { PLAN_STATE_LABELS, formatPlanDoneOn, formatPlanPostponedFrom } =
    wording.formats;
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

export function goalTextOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): string | null {
  const { formatPlanPercent, formatPlanProgress } = wording.formats;
  const { goal } = occurrence;
  return goal === null
    ? null
    : `${formatPlanProgress(goal.amount, goal.target, goal.unit)}${SEPARATOR}${formatPlanPercent(goal.percent)}`;
}

function isOpenTime(occurrence: PlanOccurrence): boolean {
  return occurrence.onAnyDay && occurrence.state === "planned";
}

export function whenTextOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): string {
  const { formatPlanTarget } = wording.formats;
  const words = wording.messages.routines;
  if (isOpenTime(occurrence)) {
    return anyDayUntil(occurrence.windowEnd, wording);
  }
  return (
    goalTextOf(occurrence, wording) ??
    timeTextOf(occurrence) ??
    (occurrence.targetKm === null
      ? words.anyTime
      : formatPlanTarget(occurrence.targetKm))
  );
}

export function lineValueOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): string {
  return whenTextOf(occurrence, wording);
}

export function lineContextOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): string | undefined {
  const { formatPlanTarget } = wording.formats;
  const parts = [
    ...(occurrence.state === "planned"
      ? []
      : [stateLabelOf(occurrence, wording)]),
    ...(occurrence.targetKm !== null && occurrence.startTime !== null
      ? [formatPlanTarget(occurrence.targetKm)]
      : []),
  ];
  return parts.length === 0 ? undefined : parts.join(SEPARATOR);
}

export function calendarTitleOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): string {
  const { formatPlanPercent } = wording.formats;
  return occurrence.goal === null
    ? occurrence.title
    : `${occurrence.title}${SEPARATOR}${formatPlanPercent(occurrence.goal.percent)}`;
}

export function detailLinesOf(
  occurrence: PlanOccurrence,
  wording: Wording,
): readonly string[] {
  const { formatPlanTarget } = wording.formats;
  return [
    ...(occurrence.goal === null
      ? []
      : [goalTextOf(occurrence, wording) ?? ""]),
    ...(occurrence.targetKm === null
      ? []
      : [formatPlanTarget(occurrence.targetKm)]),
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
    occurrence.plannedOn > within.from ? occurrence.plannedOn : within.from;
  const dayAfter = addDays(current, 1);
  return dayAfter <= within.to ? dayAfter : within.from;
}
