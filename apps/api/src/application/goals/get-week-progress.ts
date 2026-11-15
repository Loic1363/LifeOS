import {
  type CalendarDate,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekEnd, isoWeekStart } from "../../domain/calendar/iso-week.js";
import {
  type WeeklyProgress,
  weeklyProgress,
} from "../../domain/goals/weekly-progress.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate, today } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import { invalidInput } from "../invalid-input-error.js";
import type { GoalsRepository } from "./goals-repository.js";
import {
  comparedThroughFor,
  loadWeeks,
  requireIsoWeek,
} from "./week-loading.js";

const ISO_WEEK_PATH = ["isoWeek"];
const THROUGH_PATH = ["through"];

export class GetWeekProgress {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly goals: GoalsRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    isoWeekText: string,
    throughText?: string,
  ): Promise<WeeklyProgress> {
    const week = requireIsoWeek(isoWeekText, ISO_WEEK_PATH);
    const from = isoWeekStart(week);
    const currentDay = today(this.clock);
    if (compareCalendarDates(from, currentDay) > 0) {
      throw invalidInput(ISO_WEEK_PATH, "must not start in the future");
    }
    const requested = this.requestedDay(throughText, from, isoWeekEnd(week));
    const loaded = await loadWeeks(this.dayLogs, this.goals, week, week);
    return weeklyProgress({
      week,
      ...loaded,
      comparedThrough: comparedThroughFor(week, currentDay, requested),
    });
  }

  private requestedDay(
    throughText: string | undefined,
    from: CalendarDate,
    to: CalendarDate,
  ): CalendarDate | undefined {
    if (throughText === undefined) {
      return undefined;
    }
    const day = requirePastOrPresentDate(throughText, this.clock, THROUGH_PATH);
    if (
      compareCalendarDates(day, from) < 0 ||
      compareCalendarDates(day, to) > 0
    ) {
      throw invalidInput(THROUGH_PATH, "must be a day of the week");
    }
    return day;
  }
}
