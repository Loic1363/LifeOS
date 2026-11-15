import {
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../../domain/calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../../domain/calendar/iso-week.js";
import {
  type WeeklyProgress,
  weeklyProgress,
} from "../../domain/goals/weekly-progress.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import { invalidInput } from "../invalid-input-error.js";
import type { GoalsRepository } from "./goals-repository.js";
import {
  comparedThroughFor,
  loadWeeks,
  requireIsoWeek,
} from "./week-loading.js";

export const WEEK_RANGE_MAX_WEEKS = 104;

const TO_PATH = ["to"];

export class ListWeekProgress {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly goals: GoalsRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    fromText: string,
    toText: string,
  ): Promise<readonly WeeklyProgress[]> {
    const first = requireIsoWeek(fromText, ["from"]);
    const last = requireIsoWeek(toText, TO_PATH);
    const firstStart = isoWeekStart(first);
    const lastStart = isoWeekStart(last);
    const currentDay = today(this.clock);
    if (compareCalendarDates(firstStart, lastStart) > 0) {
      throw invalidInput(TO_PATH, "must not be before from");
    }
    const weekCount = daysBetween(firstStart, lastStart) / DAYS_PER_WEEK + 1;
    if (weekCount > WEEK_RANGE_MAX_WEEKS) {
      throw invalidInput(
        TO_PATH,
        `the range must cover at most ${String(WEEK_RANGE_MAX_WEEKS)} weeks`,
      );
    }
    if (compareCalendarDates(lastStart, currentDay) > 0) {
      throw invalidInput(TO_PATH, "must not start in the future");
    }
    const loaded = await loadWeeks(this.dayLogs, this.goals, first, last);
    return Array.from({ length: weekCount }, (_, index) => {
      const week = isoWeekOf(addDays(firstStart, index * DAYS_PER_WEEK));
      return weeklyProgress({
        week,
        ...loaded,
        comparedThrough: comparedThroughFor(week, currentDay),
      });
    });
  }
}
