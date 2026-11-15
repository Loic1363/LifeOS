import {
  CALENDAR_NAME_MAX_LENGTH,
  EVERY_SOURCE_INCLUDED,
  type ApiErrorIssue,
  type AutomaticSource,
  type Calendar,
  type CalendarColor,
  type CalendarInput,
  type CalendarSources,
} from "@lifeos/contracts";
import { NEW_CALENDAR_COLOR } from "./calendar-colors";

export interface CalendarForm {
  readonly name: string;
  readonly color: CalendarColor;
  readonly sources: CalendarSources;
}

export interface CalendarFormErrors {
  readonly name?: string;
  readonly form?: string;
}

export const NAME_NEEDED = "Give the calendar a name";
export const EVERY_SOURCE_SHOWN = "Everything";
export const NO_SOURCE_SHOWN = "Nothing automatic";

export function formOfCalendar(calendar: Calendar | null): CalendarForm {
  return calendar === null
    ? { name: "", color: NEW_CALENDAR_COLOR, sources: EVERY_SOURCE_INCLUDED }
    : { name: calendar.name, color: calendar.color, sources: calendar.sources };
}

export function isCalendarName(text: string): boolean {
  return text.length <= CALENDAR_NAME_MAX_LENGTH;
}

export function calendarFormErrors(form: CalendarForm): CalendarFormErrors {
  return form.name.trim() === "" ? { name: NAME_NEEDED } : {};
}

export function toCalendarInput(
  form: CalendarForm,
  calendar: Calendar | null,
): CalendarInput {
  return {
    name: form.name.trim(),
    color: form.color,
    visible: calendar?.visible ?? true,
    sources: form.sources,
  };
}

export function sourcesSummary(
  sources: CalendarSources,
  known: readonly AutomaticSource[],
): string {
  const shown = known.filter((source) => sources[source.key]);
  if (shown.length === known.length) {
    return EVERY_SOURCE_SHOWN;
  }
  return shown.length === 0
    ? NO_SOURCE_SHOWN
    : shown.map((source) => source.name).join(", ");
}

export function canDelete(calendar: Calendar | null): calendar is Calendar {
  return calendar !== null && !calendar.isDefault;
}

export function toCalendarFormErrors(
  issues: readonly ApiErrorIssue[],
): CalendarFormErrors {
  const name = issues.find((issue) => issue.path === "name");
  const other = issues.find((issue) => issue.path !== "name");
  return {
    ...(name === undefined ? {} : { name: name.message }),
    ...(other === undefined ? {} : { form: other.message }),
  };
}

export function deletionQuestion(calendar: Calendar): string {
  const { name, eventCount } = calendar;
  if (eventCount === 0) {
    return `Delete "${name}"?`;
  }
  const events =
    eventCount === 1 ? "its event" : `its ${String(eventCount)} events`;
  return `Delete "${name}" and ${events}?`;
}
