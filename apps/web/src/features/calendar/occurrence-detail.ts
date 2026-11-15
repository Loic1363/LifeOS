import type { Occurrence } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatDate,
  formatDistance,
  formatDuration,
  formatLongDate,
  formatPace,
  formatTimeRange,
} from "../../style";
import type { CalendarTone } from "../../ui";
import type { CalendarDirectory } from "./calendar-directory";
import { lastDayOf } from "./event-layout";

const SEPARATOR = " · ";
export const ALL_DAY = "All day";
export const HOLIDAY_NOTE = "Public holiday in Belgium";

export function occurrenceTimeText(occurrence: Occurrence): string {
  if (occurrence.allDay || occurrence.startTime === null) {
    return ALL_DAY;
  }
  return occurrence.endTime === null
    ? occurrence.startTime
    : formatTimeRange(occurrence.startTime, occurrence.endTime);
}

export function runFiguresText(occurrence: Occurrence): string | undefined {
  const { run } = occurrence;
  if (run === null) {
    return undefined;
  }
  const parts = [
    ...(run.distanceM === null ? [] : [formatDistance(run.distanceM)]),
    ...(run.paceSecondsPerKm === null
      ? []
      : [formatPace(run.paceSecondsPerKm)]),
  ];
  return parts.length === 0 ? undefined : parts.join(SEPARATOR);
}

function dayText(day: string): string {
  return formatDate(toLocalDate(day));
}

export function occurrenceWhenText(occurrence: Occurrence): string {
  const { startDate, endDate, startTime, endTime } = occurrence;
  if (occurrence.allDay || startTime === null) {
    return startDate === endDate
      ? formatLongDate(toLocalDate(startDate))
      : `${dayText(startDate)} – ${dayText(endDate)}`;
  }
  if (endTime === null) {
    return `${dayText(startDate)}${SEPARATOR}${startTime}`;
  }
  return lastDayOf(occurrence) === startDate
    ? `${dayText(startDate)}${SEPARATOR}${formatTimeRange(startTime, endTime)}`
    : `${dayText(startDate)} ${startTime} – ${dayText(endDate)} ${endTime}`;
}

export interface OccurrenceDetail {
  readonly tone: CalendarTone;
  readonly calendar: string;
  readonly title: string;
  readonly lines: readonly string[];
}

function extraLines(occurrence: Occurrence): readonly string[] {
  if (occurrence.kind === "holiday") {
    return [HOLIDAY_NOTE];
  }
  const figures = runFiguresText(occurrence);
  const duration = occurrence.run?.durationSeconds ?? null;
  const parts = [
    ...(figures === undefined ? [] : [figures]),
    ...(duration === null ? [] : [formatDuration(duration)]),
  ];
  return parts.length === 0 ? [] : [parts.join(SEPARATOR)];
}

export function occurrenceDetail(
  occurrence: Occurrence,
  directory: CalendarDirectory,
): OccurrenceDetail {
  const calendar = directory(occurrence);
  return {
    tone: calendar.tone,
    calendar: calendar.name,
    title: occurrence.title,
    lines: [occurrenceWhenText(occurrence), ...extraLines(occurrence)],
  };
}
