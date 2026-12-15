import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { isoWeekOf } from "../../domain/calendar/iso-week.js";
import { weeklyTargets } from "../../domain/goals/weekly-targets.js";
import { setsPerDay } from "../../domain/gym/gym-session.js";
import { newSenseDays } from "../../domain/learning/new-senses.js";
import { RECORDS_EARLIEST_DATE } from "../../domain/records/records.js";
import type { StatisticsSources } from "../../domain/statistics/daily-values.js";
import {
  type StatisticsInsights,
  loadedPeriod,
  statisticsInsights,
} from "../../domain/statistics/statistics-insights.js";
import type { StatisticsPeriodDays } from "../../domain/statistics/statistics-thresholds.js";
import {
  type NextThreshold,
  nextThreshold,
} from "../../domain/weight/next-threshold.js";
import { trendWindowEndingOn, weightTrend } from "../../domain/weight/trend.js";
import type { Clock } from "../clock.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";
import type { BookRepository } from "../learning/book-repository.js";
import type { SeriesRepository } from "../learning/series-repository.js";
import type { VideoRepository } from "../learning/video-repository.js";
import type { VocabularyRepository } from "../learning/vocabulary-repository.js";

export interface StatisticsReaders {
  readonly dayLogs: Pick<
    DayLogRepository,
    "findRange" | "listWeights" | "findFirstWeight" | "findLastWeight"
  >;
  readonly garminRecords: Pick<
    GarminRecordRepository,
    "findSleeps" | "findDailySummaries" | "findActivities"
  >;
  readonly goals: Pick<GoalsRepository, "load">;
  readonly gym: Pick<GymRepository, "findWorkoutsUntil">;
  readonly series: Pick<SeriesRepository, "findViewingsBetween">;
  readonly videos: Pick<VideoRepository, "findBetween">;
  readonly books: Pick<BookRepository, "list">;
  readonly vocabulary: Pick<VocabularyRepository, "list">;
}

export class GetStatisticsInsights {
  constructor(
    private readonly readers: StatisticsReaders,
    private readonly clock: Clock,
  ) {}

  async execute(days: StatisticsPeriodDays): Promise<StatisticsInsights> {
    const today = defaultEntryDate(this.clock.now());
    const [sources, goals] = await Promise.all([
      this.sources(today, days),
      this.readers.goals.load(),
    ]);
    const week = isoWeekOf(today);
    return statisticsInsights({
      today,
      days,
      sources,
      goals,
      week: weeklyTargets({ ...sources, week, through: today, goals }),
      milestone: await this.milestone(today, goals.targetWeightKg),
    });
  }

  private async sources(
    today: CalendarDate,
    days: StatisticsPeriodDays,
  ): Promise<StatisticsSources> {
    const { readers } = this;
    const { from } = loadedPeriod(today, days);
    const [
      dayLogs,
      sleeps,
      summaries,
      activities,
      workouts,
      viewings,
      videos,
      books,
      words,
    ] = await Promise.all([
      readers.dayLogs.findRange(from, today),
      readers.garminRecords.findSleeps(from, today),
      readers.garminRecords.findDailySummaries(from, today),
      readers.garminRecords.findActivities(from, today),
      readers.gym.findWorkoutsUntil(today),
      readers.series.findViewingsBetween(RECORDS_EARLIEST_DATE, today),
      readers.videos.findBetween(RECORDS_EARLIEST_DATE, today),
      readers.books.list(),
      readers.vocabulary.list(),
    ]);
    return {
      days: dayLogs,
      sleeps,
      summaries,
      activities,
      gymDays: setsPerDay(workouts),
      viewings,
      videos,
      books: books.map((book) => book.marks),
      newWordDays: newSenseDays(words),
    };
  }

  private async milestone(
    today: CalendarDate,
    targetWeightKg: number | null,
  ): Promise<NextThreshold | null> {
    const { dayLogs } = this.readers;
    const [first, latest] = await Promise.all([
      dayLogs.findFirstWeight(),
      dayLogs.findLastWeight(),
    ]);
    if (latest === null) {
      return null;
    }
    const window = trendWindowEndingOn(latest.date);
    return nextThreshold({
      startWeightKg: first?.weightKg ?? null,
      latestWeightKg: latest.weightKg,
      targetWeightKg,
      trend: weightTrend(await dayLogs.listWeights(window.from, window.to)),
      today,
    });
  }
}
