import type { CalendarDate } from "../calendar/calendar-date.js";

export interface LoggedWeight {
  readonly date: CalendarDate;
  readonly weightKg: number;
  readonly estimated?: boolean;
}

export function isEstimated(weight: LoggedWeight): boolean {
  return weight.estimated === true;
}
