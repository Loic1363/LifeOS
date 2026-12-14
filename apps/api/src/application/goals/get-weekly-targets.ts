import {
  type CalendarDate,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekEnd, isoWeekStart } from "../../domain/calendar/iso-week.js";
import {
  type WeeklyTargets,
  weeklyTargets,
} from "../../domain/goals/weekly-targets.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate, today } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";
import { invalidInput } from "../invalid-input-error.js";
import type { BookRepository } from "../learning/book-repository.js";
import type { SeriesRepository } from "../learning/series-repository.js";
import type { VideoRepository } from "../learning/video-repository.js";
import type { GoalsRepository } from "./goals-repository.js";
import { comparedThroughFor, requireIsoWeek } from "./week-loading.js";

const ISO_WEEK_PATH = ["isoWeek"];
const THROUGH_PATH = ["through"];

export interface WeeklyTargetSources {
  readonly dayLogs: Pick<DayLogRepository, "findRange">;
  readonly goals: Pick<GoalsRepository, "load">;
  readonly gym: Pick<GymRepository, "countSetsPerDay">;
  readonly series: Pick<SeriesRepository, "findViewingsBetween">;
  readonly videos: Pick<VideoRepository, "findBetween">;
  readonly books: Pick<BookRepository, "list">;
  readonly garminRecords: Pick<GarminRecordRepository, "findActivities">;
}

export class GetWeeklyTargets {
  constructor(
    private readonly sources: WeeklyTargetSources,
    private readonly clock: Clock,
  ) {}

  async execute(
    isoWeekText: string,
    throughText?: string,
  ): Promise<WeeklyTargets> {
    const week = requireIsoWeek(isoWeekText, ISO_WEEK_PATH);
    const from = isoWeekStart(week);
    const to = isoWeekEnd(week);
    const currentDay = today(this.clock);
    if (compareCalendarDates(from, currentDay) > 0) {
      throw invalidInput(ISO_WEEK_PATH, "must not start in the future");
    }
    const through = comparedThroughFor(
      week,
      currentDay,
      this.requestedDay(throughText, from, to),
    );
    const { sources } = this;
    const [days, goals, gymDays, viewings, videos, books, activities] =
      await Promise.all([
        sources.dayLogs.findRange(from, through),
        sources.goals.load(),
        sources.gym.countSetsPerDay(from, through),
        sources.series.findViewingsBetween(from, through),
        sources.videos.findBetween(from, through),
        sources.books.list(),
        sources.garminRecords.findActivities(from, through),
      ]);
    return weeklyTargets({
      week,
      through,
      goals,
      days,
      gymDays,
      viewings,
      videos,
      books: books.map((book) => book.marks),
      activities,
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
