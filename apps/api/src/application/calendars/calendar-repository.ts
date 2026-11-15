import type {
  CalendarDetails,
  UserCalendar,
} from "../../domain/calendars/user-calendar.js";

export interface CalendarWithEventCount extends UserCalendar {
  readonly eventCount: number;
}

export interface CalendarRepository {
  list(): Promise<readonly CalendarWithEventCount[]>;
  find(id: number): Promise<UserCalendar | null>;
  add(details: CalendarDetails): Promise<UserCalendar>;
  update(id: number, details: CalendarDetails): Promise<UserCalendar | null>;
  removeWithEvents(id: number): Promise<boolean>;
  keepOnlyDefault(details: CalendarDetails): Promise<UserCalendar>;
}

export const CALENDAR_REPOSITORY = Symbol("CalendarRepository");
