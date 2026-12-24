import {
  type CalendarDate,
  calendarDateRange,
  compareCalendarDates,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import type { DayLog } from "../day/day-log.js";
import { alcoholicDrinks } from "../day/day-totals.js";
import type { CalendarEvent } from "./event.js";
import { eventOccurrences } from "./event-occurrences.js";
import type { PublicDay } from "./public-days.js";

export interface DayMark {
  readonly date: CalendarDate;
  readonly publicDays: readonly PublicDay[];
  readonly dayOff: boolean;
  readonly outings: number;
  readonly alcoholicDrinks: number;
}

export interface DayMarkSources {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly publicDays: readonly PublicDay[];
  readonly events: readonly CalendarEvent[];
  readonly dayLogs: readonly DayLog[];
}

function laterOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) >= 0 ? left : right;
}

function earlierOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) <= 0 ? left : right;
}

export function dayOffDatesBetween(
  events: readonly CalendarEvent[],
  from: CalendarDate,
  to: CalendarDate,
): ReadonlySet<string> {
  const dates = new Set<string>();
  for (const event of events.filter(({ dayOff }) => dayOff)) {
    for (const { startDate, endDate } of eventOccurrences(event, from, to)) {
      const first = laterOf(startDate, from);
      const last = earlierOf(endDate, to);
      if (compareCalendarDates(first, last) <= 0) {
        for (const date of calendarDateRange(first, last)) {
          dates.add(formatCalendarDate(date));
        }
      }
    }
  }
  return dates;
}

function hasAReason(mark: DayMark): boolean {
  return (
    mark.publicDays.length > 0 ||
    mark.dayOff ||
    mark.outings > 0 ||
    mark.alcoholicDrinks > 0
  );
}

export function dayMarksBetween({
  from,
  to,
  publicDays,
  events,
  dayLogs,
}: DayMarkSources): readonly DayMark[] {
  const daysOff = dayOffDatesBetween(events, from, to);
  const logs = new Map(
    dayLogs.map((day) => [formatCalendarDate(day.date), day]),
  );
  return calendarDateRange(from, to)
    .map((date): DayMark => {
      const text = formatCalendarDate(date);
      const log = logs.get(text);
      return {
        date,
        publicDays: publicDays.filter(
          (day) => formatCalendarDate(day.date) === text,
        ),
        dayOff: daysOff.has(text),
        outings: log?.outings.length ?? 0,
        alcoholicDrinks: log === undefined ? 0 : alcoholicDrinks(log.drinks),
      };
    })
    .filter(hasAReason);
}
