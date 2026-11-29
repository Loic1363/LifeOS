import { addDays } from "../calendar/calendar-date.js";
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from "../calendar/time-of-day.js";
import type { GarminActivity } from "../garmin/garmin-records.js";
import {
  type LocalDateTime,
  dateOfLocalDateTime,
} from "../garmin/local-date-time.js";
import { isRun, paceSecondsPerKm } from "../garmin/runs.js";
import type { Occurrence } from "./occurrence.js";

export const RUN_TITLE = "Run";

const SECONDS_PER_MINUTE = 60;
const HOUR_OFFSET = "YYYY-MM-DDT".length;
const MINUTE_OFFSET = "YYYY-MM-DDTHH:".length;
const TWO_DIGITS = 2;

function minuteOfLocalDateTime(value: LocalDateTime): number {
  const hours = Number(value.slice(HOUR_OFFSET, HOUR_OFFSET + TWO_DIGITS));
  const minutes = Number(
    value.slice(MINUTE_OFFSET, MINUTE_OFFSET + TWO_DIGITS),
  );
  return hours * MINUTES_PER_HOUR + minutes;
}

export function runOccurrence(activity: GarminActivity): Occurrence | null {
  if (!isRun(activity.typeKey)) {
    return null;
  }
  const startDate = dateOfLocalDateTime(activity.startLocal);
  const startMinute = minuteOfLocalDateTime(activity.startLocal);
  const lastMinute =
    activity.durationSeconds === null
      ? null
      : startMinute +
        Math.max(1, Math.round(activity.durationSeconds / SECONDS_PER_MINUTE));
  return {
    key: `run-${String(activity.activityId)}`,
    kind: "run",
    calendarId: null,
    source: "runs",
    eventId: null,
    title: RUN_TITLE,
    allDay: false,
    startDate,
    startMinute,
    endDate:
      lastMinute === null
        ? startDate
        : addDays(startDate, Math.floor(lastMinute / MINUTES_PER_DAY)),
    endMinute: lastMinute === null ? null : lastMinute % MINUTES_PER_DAY,
    recurring: false,
    run: {
      distanceM: activity.distanceM,
      durationSeconds: activity.durationSeconds,
      paceSecondsPerKm: paceSecondsPerKm(activity.averageSpeedMps),
    },
    plan: null,
  };
}
