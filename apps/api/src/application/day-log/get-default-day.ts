import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { Clock } from "../clock.js";

export class GetDefaultDay {
  constructor(private readonly clock: Clock) {}

  execute(): CalendarDate {
    return defaultEntryDate(this.clock.now());
  }
}
