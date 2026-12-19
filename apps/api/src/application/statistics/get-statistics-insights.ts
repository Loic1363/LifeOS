import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type CalendarDate,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekOf } from "../../domain/calendar/iso-week.js";
import type { Language } from "../../domain/language/language.js";
import { weeklyTargets } from "../../domain/goals/weekly-targets.js";
import {
  type StatisticsInsights,
  statisticsInsights,
} from "../../domain/statistics/statistics-insights.js";
import {
  type AskedPeriod,
  loadedPeriod,
} from "../../domain/statistics/statistics-period.js";
import {
  type NextThreshold,
  nextThreshold,
} from "../../domain/weight/next-threshold.js";
import { trendWindowEndingOn, weightTrend } from "../../domain/weight/trend.js";
import type { Clock } from "../clock.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import {
  type EntryReaders,
  type StartReaders,
  loadEntries,
  loadSources,
  loadStart,
} from "./statistics-start-loading.js";

export interface StatisticsReaders extends EntryReaders, StartReaders {
  readonly dayLogs: Pick<
    DayLogRepository,
    | "listLoggedDates"
    | "findRange"
    | "listWeights"
    | "findFirstWeight"
    | "findLastWeight"
  >;
  readonly garminRecords: Pick<
    GarminRecordRepository,
    "findSleeps" | "findDailySummaries" | "findActivities"
  >;
  readonly goals: Pick<GoalsRepository, "load">;
}

export class GetStatisticsInsights {
  constructor(
    private readonly readers: StatisticsReaders,
    private readonly clock: Clock,
  ) {}

  async execute(
    asked: AskedPeriod,
    language: Language,
  ): Promise<StatisticsInsights> {
    const today = defaultEntryDate(this.clock.now());
    const [entries, goals] = await Promise.all([
      loadEntries(this.readers, today),
      this.readers.goals.load(),
    ]);
    const { from: start } = await loadStart(this.readers, entries, today);
    const sources = await loadSources(
      this.readers,
      entries,
      loadedPeriod(asked, start, today),
    );
    const week = isoWeekOf(today);
    return statisticsInsights({
      today,
      language,
      asked,
      start,
      sources,
      goals,
      week: weeklyTargets({
        ...sources,
        week,
        through: today,
        countedFrom: start,
        goals,
      }),
      milestone: await this.milestone(today, start, goals.targetWeightKg),
    });
  }

  private async milestone(
    today: CalendarDate,
    start: CalendarDate,
    targetWeightKg: number | null,
  ): Promise<NextThreshold | null> {
    const { dayLogs } = this.readers;
    const [first, latest] = await Promise.all([
      dayLogs.findFirstWeight(),
      dayLogs.findLastWeight(),
    ]);
    const isCounted = (date: CalendarDate): boolean =>
      compareCalendarDates(date, start) >= 0;
    if (latest === null || !isCounted(latest.date)) {
      return null;
    }
    const window = trendWindowEndingOn(latest.date);
    return nextThreshold({
      startWeightKg:
        first !== null && isCounted(first.date) ? first.weightKg : null,
      latestWeightKg: latest.weightKg,
      targetWeightKg,
      trend: weightTrend(
        await dayLogs.listWeights(
          isCounted(window.from) ? window.from : start,
          window.to,
        ),
      ),
      today,
    });
  }
}
