import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";

const DAY_PATH = ["day"];

export function logDayOf(text: string | undefined, clock: Clock): CalendarDate {
  return text === undefined
    ? defaultEntryDate(clock.now())
    : requirePastOrPresentDate(text, clock, DAY_PATH);
}
