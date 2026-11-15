import type { CalendarDate } from "../calendar/calendar-date.js";

export interface LoggedWeight {
  readonly date: CalendarDate;
  readonly weightKg: number;
}
