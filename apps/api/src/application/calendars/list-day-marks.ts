import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type DayMark,
  dayMarksBetween,
} from "../../domain/calendars/day-marks.js";
import {
  DEFAULT_HOLIDAY_COUNTRY,
  type HolidayCountry,
  publicDaysBetween,
} from "../../domain/calendars/public-days.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { CalendarEventRepository } from "./calendar-event-repository.js";
import type { CalendarRepository } from "./calendar-repository.js";
import { requireOccurrenceRange } from "./list-occurrences.js";

export interface DayMarkList {
  readonly country: HolidayCountry;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly days: readonly DayMark[];
}

export class ListDayMarks {
  constructor(
    private readonly calendars: CalendarRepository,
    private readonly events: CalendarEventRepository,
    private readonly dayLogs: DayLogRepository,
  ) {}

  async execute(
    fromText: string,
    toText: string,
    country: HolidayCountry = DEFAULT_HOLIDAY_COUNTRY,
  ): Promise<DayMarkList> {
    const { from, to } = requireOccurrenceRange(fromText, toText);
    const calendarIds = (await this.calendars.list()).map(({ id }) => id);
    const [events, dayLogs] = await Promise.all([
      this.events.findPossiblyBetween(from, to, calendarIds),
      this.dayLogs.findRange(from, to),
    ]);
    return {
      country,
      from,
      to,
      days: dayMarksBetween({
        from,
        to,
        publicDays: publicDaysBetween(country, from, to),
        events,
        dayLogs,
      }),
    };
  }
}
