import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { roundTo } from "../numbers/rounding.js";
import type { GarminActivity } from "./garmin-records.js";
import { dateOfLocalDateTime } from "./local-date-time.js";
import { isRun } from "./runs.js";

export interface RunningTotal {
  readonly distanceM: number;
  readonly runs: number;
}

const DISTANCE_DECIMALS = 1;

export function activityDate(activity: GarminActivity): CalendarDate {
  return dateOfLocalDateTime(activity.startLocal);
}

export function runningTotal(
  activities: readonly GarminActivity[],
  from: CalendarDate,
  to: CalendarDate,
): RunningTotal {
  const runs = activities.filter((activity) => {
    const date = activityDate(activity);
    return (
      isRun(activity.typeKey) &&
      compareCalendarDates(date, from) >= 0 &&
      compareCalendarDates(date, to) <= 0
    );
  });
  const distanceM = runs.reduce(
    (total, run) => total + (run.distanceM ?? 0),
    0,
  );
  return {
    distanceM: roundTo(distanceM, DISTANCE_DECIMALS),
    runs: runs.length,
  };
}
