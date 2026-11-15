import {
  calendarDateRange,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../../domain/day/day-log.js";
import type { Clock } from "../clock.js";
import { requireDayRange } from "./day-date.js";
import type { DayLogRepository } from "./day-log-repository.js";
import { type DayView, toDayView } from "./day-view.js";

export class ListDaySummaries {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(fromText: string, toText: string): Promise<readonly DayView[]> {
    const { from, to } = requireDayRange(fromText, toText, this.clock);
    const stored = await this.dayLogs.findRange(from, to);
    const byDate = new Map<string, DayLog>(
      stored.map((day) => [formatCalendarDate(day.date), day]),
    );
    return calendarDateRange(from, to).map((date) =>
      toDayView(byDate.get(formatCalendarDate(date)) ?? emptyDayLog(date)),
    );
  }
}
