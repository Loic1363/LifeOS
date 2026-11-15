import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  CalendarEvent,
  EventDetails,
} from "../../domain/calendars/event.js";

export interface CalendarEventRepository {
  find(id: number): Promise<CalendarEvent | null>;
  add(details: EventDetails): Promise<CalendarEvent>;
  update(id: number, details: EventDetails): Promise<CalendarEvent | null>;
  remove(id: number): Promise<boolean>;
  findPossiblyBetween(
    from: CalendarDate,
    to: CalendarDate,
    calendarIds: readonly number[],
  ): Promise<readonly CalendarEvent[]>;
  count(): Promise<number>;
}

export const CALENDAR_EVENT_REPOSITORY = Symbol("CalendarEventRepository");
