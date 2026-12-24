import {
  type CalendarDate,
  daysBetween,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { parseMinuteOfDay } from "../calendar/time-of-day.js";
import {
  IssueCollector,
  type Validated,
  invalid,
} from "../validation/issue.js";
import {
  type Recurrence,
  type RecurrenceDraft,
  createRecurrence,
} from "./recurrence.js";

export const EVENT_TITLE_MIN_LENGTH = 1;
export const EVENT_TITLE_MAX_LENGTH = 120;
export const EVENT_NOTES_MAX_LENGTH = 2000;
export const EVENT_MAX_SPAN_DAYS = 31;

export interface EventDetails {
  readonly calendarId: number;
  readonly title: string;
  readonly notes: string | null;
  readonly allDay: boolean;
  readonly dayOff: boolean;
  readonly startDate: CalendarDate;
  readonly startMinute: number | null;
  readonly endDate: CalendarDate;
  readonly endMinute: number | null;
  readonly recurrence: Recurrence | null;
}

export interface CalendarEvent extends EventDetails {
  readonly id: number;
}

export interface EventDraft {
  readonly calendarId: number;
  readonly title: string;
  readonly notes: string | null;
  readonly allDay: boolean;
  readonly dayOff: boolean;
  readonly startDate: string;
  readonly startTime: string | null;
  readonly endDate: string;
  readonly endTime: string | null;
  readonly recurrence: RecurrenceDraft | null;
}

interface Minutes {
  readonly startMinute: number | null;
  readonly endMinute: number | null;
}

const NO_MINUTES: Minutes = { startMinute: null, endMinute: null };

function validateTitle(title: string, collector: IssueCollector): string {
  const trimmed = title.trim();
  if (
    trimmed.length < EVENT_TITLE_MIN_LENGTH ||
    trimmed.length > EVENT_TITLE_MAX_LENGTH
  ) {
    collector.add(
      ["title"],
      `must be between ${String(EVENT_TITLE_MIN_LENGTH)} and ${String(EVENT_TITLE_MAX_LENGTH)} characters`,
    );
  }
  return trimmed;
}

function validateNotes(
  notes: string | null,
  collector: IssueCollector,
): string | null {
  const trimmed = notes?.trim() ?? "";
  if (trimmed.length > EVENT_NOTES_MAX_LENGTH) {
    collector.add(
      ["notes"],
      `must be at most ${String(EVENT_NOTES_MAX_LENGTH)} characters`,
    );
  }
  return trimmed === "" ? null : trimmed;
}

function validateAllDayTimes(
  draft: EventDraft,
  collector: IssueCollector,
): Minutes {
  if (draft.startTime !== null) {
    collector.add(["startTime"], "a start time belongs to a timed event");
  }
  if (draft.endTime !== null) {
    collector.add(["endTime"], "an end time belongs to a timed event");
  }
  return NO_MINUTES;
}

function requiredMinute(
  text: string | null,
  field: "startTime" | "endTime",
  collector: IssueCollector,
): number | null {
  if (text === null) {
    collector.add([field], "a timed event needs this time");
    return null;
  }
  return collector.take(parseMinuteOfDay(text, [field]), null);
}

function validateTimedTimes(
  draft: EventDraft,
  collector: IssueCollector,
): Minutes {
  if (draft.dayOff) {
    collector.add(["dayOff"], "a day off is an all-day event");
  }
  return {
    startMinute: requiredMinute(draft.startTime, "startTime", collector),
    endMinute: requiredMinute(draft.endTime, "endTime", collector),
  };
}

function validateOrder(
  startDate: CalendarDate,
  endDate: CalendarDate,
  minutes: Minutes,
  collector: IssueCollector,
): void {
  const days = daysBetween(startDate, endDate);
  if (days < 0) {
    collector.add(["endDate"], "must not be before the start date");
    return;
  }
  if (days > EVENT_MAX_SPAN_DAYS) {
    collector.add(
      ["endDate"],
      `must be at most ${String(EVENT_MAX_SPAN_DAYS)} days after the start date`,
    );
    return;
  }
  if (
    days === 0 &&
    minutes.startMinute !== null &&
    minutes.endMinute !== null &&
    minutes.endMinute <= minutes.startMinute
  ) {
    collector.add(["endTime"], "must be after the start");
  }
}

export function createEventDetails(draft: EventDraft): Validated<EventDetails> {
  const collector = new IssueCollector();
  if (!Number.isInteger(draft.calendarId) || draft.calendarId < 1) {
    collector.add(["calendarId"], "must be the identifier of a calendar");
  }
  const title = validateTitle(draft.title, collector);
  const notes = validateNotes(draft.notes, collector);
  const startDate = collector.take(
    parseCalendarDate(draft.startDate, ["startDate"]),
    null,
  );
  const endDate = collector.take(
    parseCalendarDate(draft.endDate, ["endDate"]),
    null,
  );
  const minutes = draft.allDay
    ? validateAllDayTimes(draft, collector)
    : validateTimedTimes(draft, collector);
  const recurrence =
    draft.recurrence === null
      ? null
      : collector.take(
          createRecurrence(draft.recurrence, startDate, ["recurrence"]),
          null,
        );
  if (startDate === null || endDate === null) {
    return invalid(collector.issues);
  }
  validateOrder(startDate, endDate, minutes, collector);
  return collector.result(() => ({
    calendarId: draft.calendarId,
    title,
    notes,
    allDay: draft.allDay,
    dayOff: draft.dayOff,
    startDate,
    ...minutes,
    endDate,
    recurrence,
  }));
}
