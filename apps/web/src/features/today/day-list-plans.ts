import type {
  CalendarDateText,
  PlanCategory,
  PlanOccurrence,
} from "@lifeos/contracts";
import { daysBetween, toLocalDate } from "../../data";
import { formatCapitalized, type Wording } from "../../style";
import {
  PLAN_TONES,
  lineContextOf,
  lineValueOf,
  startsToday,
  stateLabelOf,
  timeTextOf,
} from "../plans/occurrence-view";
import type { LogTexts } from "./day-log-texts";
import {
  SEPARATOR,
  areaOf,
  withChip,
  withContext,
  type DayLine,
  type DayLineAction,
  type DayLineChip,
} from "./day-list-model";

export const NEXT_PLAN_KEY = "next-plan";

export function longestRunChip(wording: Wording): DayLineChip {
  const words = wording.messages.today.list;
  return { text: words.longestRun, tone: "ok" };
}

export interface DayRun {
  readonly texts: LogTexts;
  readonly isLongest: boolean;
}

export interface PlanLines {
  readonly todo: readonly DayLine[];
  readonly done: readonly DayLine[];
  readonly carryTheRun: boolean;
}

export function routineAreaOf(
  category: PlanCategory,
  wording: Wording,
): Pick<DayLine, "area" | "areaLabel"> {
  const words = wording.messages.today.list;
  return category === "other"
    ? { area: PLAN_TONES.other, areaLabel: words.other }
    : areaOf(PLAN_TONES[category], wording);
}

export function occurrenceKey(occurrence: PlanOccurrence): string {
  return `${String(occurrence.planId)}@${occurrence.dueOn}`;
}

export function occurrenceAction(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
): Pick<DayLine, "action"> {
  const action: DayLineAction = { kind: "occurrence", occurrence };
  return occurrence.actions.length > 0 || startsToday(occurrence, today)
    ? { action }
    : {};
}

function isSettledWell(occurrence: PlanOccurrence): boolean {
  return occurrence.state === "done" || occurrence.state === "declined";
}

function flagOf(occurrence: PlanOccurrence): Pick<DayLine, "flagged"> {
  return occurrence.state === "missed" ? { flagged: true } : {};
}

function isRunOfTheDay(
  occurrence: PlanOccurrence,
  day: CalendarDateText,
): boolean {
  return (
    occurrence.category === "running" &&
    occurrence.state === "done" &&
    occurrence.doneOn === day
  );
}

function runContext(
  occurrence: PlanOccurrence,
  run: DayRun,
  wording: Wording,
): string | undefined {
  const { formatPlanTarget } = wording.formats;
  const words = wording.messages.today.list;
  const parts = [
    ...(run.texts.detail === undefined ? [] : [run.texts.detail]),
    ...(occurrence.targetKm === null
      ? []
      : [words.routineOf(formatPlanTarget(occurrence.targetKm))]),
  ];
  return parts.length === 0 ? undefined : parts.join(SEPARATOR);
}

function planLine(
  occurrence: PlanOccurrence,
  today: CalendarDateText,
  run: DayRun | null,
  wording: Wording,
): DayLine {
  const line = {
    key: occurrenceKey(occurrence),
    mark: occurrence.state,
    markLabel: stateLabelOf(occurrence, wording),
    name: occurrence.title,
    ...routineAreaOf(occurrence.category, wording),
    ...occurrenceAction(occurrence, today),
  };
  return run === null
    ? {
        ...line,
        value: lineValueOf(occurrence, wording),
        ...flagOf(occurrence),
        ...withContext(lineContextOf(occurrence, wording)),
      }
    : {
        ...line,
        value: run.texts.value,
        ...withChip(run.isLongest ? longestRunChip(wording) : undefined),
        ...withContext(runContext(occurrence, run, wording)),
      };
}

export function planLines(
  occurrences: readonly PlanOccurrence[],
  today: CalendarDateText,
  day: CalendarDateText,
  run: DayRun | null,
  wording: Wording,
): PlanLines {
  const carrier =
    run === null
      ? undefined
      : occurrences.find((occurrence) => isRunOfTheDay(occurrence, day));
  const lineOf = (occurrence: PlanOccurrence): DayLine =>
    planLine(occurrence, today, occurrence === carrier ? run : null, wording);
  return {
    todo: occurrences
      .filter((occurrence) => !isSettledWell(occurrence))
      .map(lineOf),
    done: occurrences.filter(isSettledWell).map(lineOf),
    carryTheRun: carrier !== undefined,
  };
}

export function nextPlanLine(
  next: PlanOccurrence,
  today: CalendarDateText,
  wording: Wording,
): DayLine {
  const { formatDate, formatPlanTarget } = wording.formats;
  const words = wording.messages.today.list;
  const date = formatDate(toLocalDate(next.plannedOn));
  const isTomorrow = daysBetween(today, next.plannedOn) === 1;
  const detail =
    timeTextOf(next) ??
    (next.targetKm === null ? null : formatPlanTarget(next.targetKm));
  const day = isTomorrow ? words.tomorrow : formatCapitalized(date);
  return {
    key: NEXT_PLAN_KEY,
    mark: "upcoming",
    markLabel: words.upcoming,
    name: words.next(next.title),
    ...routineAreaOf(next.category, wording),
    value: detail === null ? day : `${day}, ${detail}`,
    ...withContext(isTomorrow ? formatCapitalized(date) : undefined),
    action: { kind: "plans" },
    uncounted: true,
  };
}
