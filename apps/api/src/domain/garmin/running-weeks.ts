import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  type IsoWeek,
  isoWeekEnd,
  isoWeekStart,
} from "../calendar/iso-week.js";
import type { GarminActivity } from "./garmin-records.js";
import { type RunningTotal, runningTotal } from "./running-distance.js";

export interface RunningWeek extends RunningTotal {
  readonly week: IsoWeek;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

function cutAt(end: CalendarDate, through: CalendarDate | null): CalendarDate {
  return through !== null && compareCalendarDates(through, end) < 0
    ? through
    : end;
}

export function runningWeeks(
  weeks: readonly IsoWeek[],
  activities: readonly GarminActivity[],
  through: CalendarDate | null,
): readonly RunningWeek[] {
  return weeks.map((week) => {
    const from = isoWeekStart(week);
    const to = cutAt(isoWeekEnd(week), through);
    return { week, from, to, ...runningTotal(activities, from, to) };
  });
}
