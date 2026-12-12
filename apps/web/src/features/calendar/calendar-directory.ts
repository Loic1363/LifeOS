import type { CalendarsResponse, Occurrence } from "@lifeos/contracts";
import type { CalendarTone } from "../../ui";
import { toneOf } from "../plans/occurrence-view";

export interface OccurrenceCalendar {
  readonly name: string;
  readonly tone: CalendarTone;
}

export type CalendarDirectory = (occurrence: Occurrence) => OccurrenceCalendar;

export const ROUTINES = "Routines";

const UNKNOWN_CALENDAR: OccurrenceCalendar = {
  name: "Calendar",
  tone: "neutral",
};

export function directoryOf(
  calendars: CalendarsResponse | undefined,
): CalendarDirectory {
  return (occurrence) => {
    if (occurrence.plan !== null) {
      return { name: ROUTINES, tone: toneOf(occurrence.plan) };
    }
    const found =
      occurrence.source === null
        ? calendars?.calendars.find(
            (calendar) => calendar.id === occurrence.calendarId,
          )
        : calendars?.sources.find((source) => source.key === occurrence.source);
    return found === undefined
      ? UNKNOWN_CALENDAR
      : { name: found.name, tone: found.color };
  };
}
