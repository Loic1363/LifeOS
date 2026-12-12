import type { CalendarDateText, Occurrence } from "@lifeos/contracts";
import { addDays } from "../../data";

export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export function minuteOf(time: string): number {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * MINUTES_PER_HOUR + Number(minutes);
}

export function lastDayOf(occurrence: Occurrence): CalendarDateText {
  const endsAtMidnight =
    !occurrence.allDay &&
    occurrence.endTime === "00:00" &&
    occurrence.endDate > occurrence.startDate;
  return endsAtMidnight ? addDays(occurrence.endDate, -1) : occurrence.endDate;
}

export function coversDay(
  occurrence: Occurrence,
  day: CalendarDateText,
): boolean {
  return occurrence.startDate <= day && day <= lastDayOf(occurrence);
}
