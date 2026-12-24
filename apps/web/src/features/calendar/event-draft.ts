import {
  EVENT_MAX_SPAN_DAYS,
  RECURRENCE_FREQUENCIES,
  RECURRENCE_INTERVAL_MAX,
  RECURRENCE_INTERVAL_MIN,
  type ApiErrorIssue,
  type CalendarDateText,
  type CalendarEvent,
  type CalendarEventInput,
  type RecurrenceFrequency,
} from "@lifeos/contracts";
import { addDays, daysBetween, toLocalDate } from "../../data";
import { formatDate, formatDayMonthYear, formatTimeRange } from "../../style";
import { MINUTES_PER_DAY, MINUTES_PER_HOUR, minuteOf } from "./event-times";

export type RepeatChoice = "never" | RecurrenceFrequency;

export interface EventDraft {
  readonly title: string;
  readonly calendarId: number | null;
  readonly allDay: boolean;
  readonly dayOff: boolean;
  readonly startDate: string;
  readonly startTime: string;
  readonly endDate: string;
  readonly endTime: string;
  readonly repeat: RepeatChoice;
  readonly interval: string;
  readonly until: string;
  readonly notes: string;
}

export type EventField =
  | "title"
  | "calendarId"
  | "startDate"
  | "startTime"
  | "endDate"
  | "endTime"
  | "interval"
  | "until"
  | "notes"
  | "form";

export type EventErrors = Partial<Record<EventField, string>>;

export interface EventStart {
  readonly date: CalendarDateText;
  readonly minute: number | null;
}

export const DEFAULT_DURATION_MINUTES = 60;
export const DEFAULT_START_MINUTE = 9 * MINUTES_PER_HOUR;
export const LAST_START_MINUTE = MINUTES_PER_DAY - DEFAULT_DURATION_MINUTES;

export const REPEAT_OPTIONS: readonly { value: RepeatChoice; label: string }[] =
  [
    { value: "never", label: "Never" },
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
  ];

const PERIODS: Readonly<
  Record<RecurrenceFrequency, { one: string; several: string }>
> = {
  daily: { one: "day", several: "days" },
  weekly: { one: "week", several: "weeks" },
  monthly: { one: "month", several: "months" },
  yearly: { one: "year", several: "years" },
};

export const DAY_OFF_LABEL = "Day off";

const INTERVAL_TEXT = /^\d{0,2}$/;
const SEPARATOR = " · ";

interface Moment {
  readonly date: string;
  readonly minute: number;
}

export function timeOf(minute: number): string {
  const hours = Math.floor(minute / MINUTES_PER_HOUR);
  return `${String(hours).padStart(2, "0")}:${String(minute % MINUTES_PER_HOUR).padStart(2, "0")}`;
}

function shifted(moment: Moment, minutes: number): Moment {
  const total = moment.minute + minutes;
  const days = Math.floor(total / MINUTES_PER_DAY);
  return {
    date: addDays(moment.date, days),
    minute: total - days * MINUTES_PER_DAY,
  };
}

export function newEventDraft(
  start: EventStart,
  calendarId: number | null,
): EventDraft {
  const shared = {
    title: "",
    calendarId,
    dayOff: false,
    startDate: start.date,
    repeat: "never" as const,
    interval: String(RECURRENCE_INTERVAL_MIN),
    until: "",
    notes: "",
  };
  if (start.minute === null) {
    return {
      ...shared,
      allDay: true,
      startTime: "",
      endDate: start.date,
      endTime: "",
    };
  }
  const end = shifted(
    { date: start.date, minute: start.minute },
    DEFAULT_DURATION_MINUTES,
  );
  return {
    ...shared,
    allDay: false,
    startTime: timeOf(start.minute),
    endDate: end.date,
    endTime: timeOf(end.minute),
  };
}

export function draftOfEvent(event: CalendarEvent): EventDraft {
  return {
    title: event.title,
    calendarId: event.calendarId,
    allDay: event.allDay,
    dayOff: event.dayOff,
    startDate: event.startDate,
    startTime: event.startTime ?? "",
    endDate: event.endDate,
    endTime: event.endTime ?? "",
    repeat: event.recurrence?.frequency ?? "never",
    interval: String(event.recurrence?.interval ?? RECURRENCE_INTERVAL_MIN),
    until: event.recurrence?.until ?? "",
    notes: event.notes ?? "",
  };
}

export function isIntervalText(text: string): boolean {
  return INTERVAL_TEXT.test(text);
}

function intervalOf(draft: EventDraft): number {
  return Number(draft.interval);
}

function hasValidInterval(draft: EventDraft): boolean {
  const interval = intervalOf(draft);
  return (
    draft.interval !== "" &&
    interval >= RECURRENCE_INTERVAL_MIN &&
    interval <= RECURRENCE_INTERVAL_MAX
  );
}

function orderErrors(draft: EventDraft): EventErrors {
  if (draft.startDate === "" || draft.endDate === "") {
    return {};
  }
  const days = daysBetween(draft.startDate, draft.endDate);
  if (days < 0) {
    return { endDate: "Must not be before the start" };
  }
  if (days > EVENT_MAX_SPAN_DAYS) {
    return {
      endDate: `At most ${String(EVENT_MAX_SPAN_DAYS)} days after the start`,
    };
  }
  const sameDayTimes =
    !draft.allDay &&
    days === 0 &&
    draft.startTime !== "" &&
    draft.endTime !== "";
  return sameDayTimes && draft.endTime <= draft.startTime
    ? { endTime: "Must be after the start" }
    : {};
}

function recurrenceErrors(draft: EventDraft): EventErrors {
  if (draft.repeat === "never") {
    return {};
  }
  return {
    ...(hasValidInterval(draft)
      ? {}
      : {
          interval: `A whole number from ${String(RECURRENCE_INTERVAL_MIN)} to ${String(RECURRENCE_INTERVAL_MAX)}`,
        }),
    ...(draft.until !== "" &&
    draft.startDate !== "" &&
    draft.until < draft.startDate
      ? { until: "Must not be before the start" }
      : {}),
  };
}

export function draftErrors(draft: EventDraft): EventErrors {
  const needsTime = (text: string): boolean => !draft.allDay && text === "";
  return {
    ...(draft.title.trim() === "" ? { title: "Give the event a title" } : {}),
    ...(draft.calendarId === null ? { calendarId: "Choose a calendar" } : {}),
    ...(draft.startDate === "" ? { startDate: "Choose a date" } : {}),
    ...(draft.endDate === "" ? { endDate: "Choose a date" } : {}),
    ...(needsTime(draft.startTime) ? { startTime: "Choose a time" } : {}),
    ...(needsTime(draft.endTime) ? { endTime: "Choose a time" } : {}),
    ...orderErrors(draft),
    ...recurrenceErrors(draft),
  };
}

export function toEventInput(draft: EventDraft): CalendarEventInput {
  if (draft.calendarId === null) {
    throw new Error("An event needs a calendar before it is saved");
  }
  const notes = draft.notes.trim();
  return {
    calendarId: draft.calendarId,
    title: draft.title.trim(),
    notes: notes === "" ? null : notes,
    allDay: draft.allDay,
    dayOff: draft.allDay && draft.dayOff,
    startDate: draft.startDate,
    startTime: draft.allDay ? null : draft.startTime,
    endDate: draft.endDate,
    endTime: draft.allDay ? null : draft.endTime,
    recurrence:
      draft.repeat === "never"
        ? null
        : {
            frequency: draft.repeat,
            interval: intervalOf(draft),
            until: draft.until === "" ? null : draft.until,
          },
  };
}

const ISSUE_FIELDS: Readonly<Record<string, EventField>> = {
  title: "title",
  calendarId: "calendarId",
  startDate: "startDate",
  startTime: "startTime",
  endDate: "endDate",
  endTime: "endTime",
  notes: "notes",
  "recurrence.interval": "interval",
  "recurrence.until": "until",
};

export function toEventErrors(issues: readonly ApiErrorIssue[]): EventErrors {
  const errors: EventErrors = {};
  for (const issue of issues) {
    const field = ISSUE_FIELDS[issue.path] ?? "form";
    errors[field] ??= issue.message;
  }
  return errors;
}

function durationOf(draft: EventDraft): number | null {
  if (
    draft.startDate === "" ||
    draft.endDate === "" ||
    (!draft.allDay && (draft.startTime === "" || draft.endTime === ""))
  ) {
    return null;
  }
  const days = daysBetween(draft.startDate, draft.endDate) * MINUTES_PER_DAY;
  return draft.allDay
    ? days
    : days + minuteOf(draft.endTime) - minuteOf(draft.startTime);
}

export function withStart(
  draft: EventDraft,
  start: { readonly startDate?: string; readonly startTime?: string },
): EventDraft {
  const moved = { ...draft, ...start };
  const duration = durationOf(draft);
  if (
    duration === null ||
    duration < 0 ||
    moved.startDate === "" ||
    (!moved.allDay && moved.startTime === "")
  ) {
    return moved;
  }
  const end = shifted(
    {
      date: moved.startDate,
      minute: moved.allDay ? 0 : minuteOf(moved.startTime),
    },
    duration,
  );
  return {
    ...moved,
    endDate: end.date,
    endTime: moved.allDay ? "" : timeOf(end.minute),
  };
}

export function withAllDay(draft: EventDraft, allDay: boolean): EventDraft {
  if (allDay === draft.allDay) {
    return draft;
  }
  if (allDay) {
    return { ...draft, allDay, startTime: "", endTime: "" };
  }
  const end = shifted(
    { date: draft.startDate, minute: DEFAULT_START_MINUTE },
    DEFAULT_DURATION_MINUTES,
  );
  return {
    ...draft,
    allDay,
    startTime: timeOf(DEFAULT_START_MINUTE),
    endDate:
      draft.endDate !== "" && draft.endDate > end.date
        ? draft.endDate
        : end.date,
    endTime: timeOf(end.minute),
  };
}

function dayText(day: string): string {
  return day === "" ? "" : formatDate(toLocalDate(day));
}

export function whenSummary(draft: EventDraft): string {
  if (draft.startDate === "") {
    return "";
  }
  const oneDay = draft.endDate === "" || draft.endDate === draft.startDate;
  if (draft.allDay) {
    const days = oneDay
      ? `${dayText(draft.startDate)}${SEPARATOR}All day`
      : `${dayText(draft.startDate)} – ${dayText(draft.endDate)}`;
    return draft.dayOff ? `${days}${SEPARATOR}${DAY_OFF_LABEL}` : days;
  }
  if (draft.startTime === "" || draft.endTime === "") {
    return dayText(draft.startDate);
  }
  return oneDay
    ? `${dayText(draft.startDate)}${SEPARATOR}${formatTimeRange(draft.startTime, draft.endTime)}`
    : `${dayText(draft.startDate)} ${draft.startTime} – ${dayText(draft.endDate)} ${draft.endTime}`;
}

export function periodName(
  frequency: RecurrenceFrequency,
  interval: number,
): string {
  return interval === 1 ? PERIODS[frequency].one : PERIODS[frequency].several;
}

export function repeatSummary(draft: EventDraft): string {
  if (draft.repeat === "never") {
    return "Does not repeat";
  }
  const interval = hasValidInterval(draft) ? intervalOf(draft) : 1;
  const every =
    interval === 1
      ? `Every ${periodName(draft.repeat, 1)}`
      : `Every ${String(interval)} ${periodName(draft.repeat, interval)}`;
  return draft.until === ""
    ? every
    : `${every} until ${formatDayMonthYear(toLocalDate(draft.until))}`;
}

export function isRecurrenceFrequency(
  value: string,
): value is RecurrenceFrequency {
  return RECURRENCE_FREQUENCIES.some((frequency) => frequency === value);
}

export function sameDraft(left: EventDraft, right: EventDraft): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}
