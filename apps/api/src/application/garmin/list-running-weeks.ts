import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../../domain/calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../../domain/calendar/iso-week.js";
import {
  type RunningWeek,
  runningWeeks,
} from "../../domain/garmin/running-weeks.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate, today } from "../day-log/day-date.js";
import { requireIsoWeek } from "../goals/week-loading.js";
import { invalidInput } from "../invalid-input-error.js";
import type { GarminRecordRepository } from "./garmin-record-repository.js";

export const RUNNING_WEEK_RANGE_MAX_WEEKS = 104;

const TO_PATH = ["to"];

export class ListRunningWeeks {
  constructor(
    private readonly records: GarminRecordRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    fromText: string,
    toText: string,
    throughText?: string,
  ): Promise<readonly RunningWeek[]> {
    const first = requireIsoWeek(fromText, ["from"]);
    const last = requireIsoWeek(toText, TO_PATH);
    const firstStart = isoWeekStart(first);
    const lastStart = isoWeekStart(last);
    if (compareCalendarDates(firstStart, lastStart) > 0) {
      throw invalidInput(TO_PATH, "must not be before from");
    }
    const weekCount = daysBetween(firstStart, lastStart) / DAYS_PER_WEEK + 1;
    if (weekCount > RUNNING_WEEK_RANGE_MAX_WEEKS) {
      throw invalidInput(
        TO_PATH,
        `the range must cover at most ${String(RUNNING_WEEK_RANGE_MAX_WEEKS)} weeks`,
      );
    }
    if (compareCalendarDates(lastStart, today(this.clock)) > 0) {
      throw invalidInput(TO_PATH, "must not start in the future");
    }
    const through: CalendarDate | null =
      throughText === undefined
        ? null
        : requirePastOrPresentDate(throughText, this.clock, ["through"]);
    const weeks = Array.from({ length: weekCount }, (_, index) =>
      isoWeekOf(addDays(firstStart, index * DAYS_PER_WEEK)),
    );
    const activities = await this.records.findActivities(
      firstStart,
      isoWeekEnd(last),
    );
    return runningWeeks(weeks, activities, through);
  }
}
