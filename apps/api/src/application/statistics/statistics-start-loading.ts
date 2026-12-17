import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { activityDate } from "../../domain/garmin/running-distance.js";
import { setsPerDay } from "../../domain/gym/gym-session.js";
import { newSenseDays } from "../../domain/learning/new-senses.js";
import {
  type StatisticsSources,
  enteredByHandOn,
} from "../../domain/statistics/daily-values.js";
import type { StatisticsPeriod } from "../../domain/statistics/statistics-period.js";
import {
  STATISTICS_EARLIEST_DATE,
  type StatisticsStart,
  statisticsStart,
} from "../../domain/statistics/statistics-start.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";
import type { BookRepository } from "../learning/book-repository.js";
import type { SeriesRepository } from "../learning/series-repository.js";
import type { VideoRepository } from "../learning/video-repository.js";
import type { VocabularyRepository } from "../learning/vocabulary-repository.js";
import type { SettingsRepository } from "../settings/settings-repository.js";

export interface EntryReaders {
  readonly gym: Pick<GymRepository, "findWorkoutsUntil">;
  readonly series: Pick<SeriesRepository, "findViewingsBetween">;
  readonly videos: Pick<VideoRepository, "findBetween">;
  readonly books: Pick<BookRepository, "list">;
  readonly vocabulary: Pick<VocabularyRepository, "list">;
}

export interface StartReaders {
  readonly dayLogs: Pick<DayLogRepository, "listLoggedDates">;
  readonly garminRecords: Pick<
    GarminRecordRepository,
    "findSleeps" | "findDailySummaries" | "findActivities"
  >;
  readonly settings: Pick<SettingsRepository, "load">;
}

export type StoredEntries = Pick<
  StatisticsSources,
  "gymDays" | "viewings" | "videos" | "books" | "newWordDays"
>;

export interface SourceReaders {
  readonly dayLogs: Pick<DayLogRepository, "findRange">;
  readonly garminRecords: Pick<
    GarminRecordRepository,
    "findSleeps" | "findDailySummaries" | "findActivities"
  >;
}

export async function loadSources(
  { dayLogs, garminRecords }: SourceReaders,
  entries: StoredEntries,
  { from, to }: Pick<StatisticsPeriod, "from" | "to">,
): Promise<StatisticsSources> {
  const [days, sleeps, summaries, activities] = await Promise.all([
    dayLogs.findRange(from, to),
    garminRecords.findSleeps(from, to),
    garminRecords.findDailySummaries(from, to),
    garminRecords.findActivities(from, to),
  ]);
  return { ...entries, days, sleeps, summaries, activities };
}

export async function loadEntries(
  readers: EntryReaders,
  today: CalendarDate,
): Promise<StoredEntries> {
  const [workouts, viewings, videos, books, words] = await Promise.all([
    readers.gym.findWorkoutsUntil(today),
    readers.series.findViewingsBetween(STATISTICS_EARLIEST_DATE, today),
    readers.videos.findBetween(STATISTICS_EARLIEST_DATE, today),
    readers.books.list(),
    readers.vocabulary.list(),
  ]);
  return {
    gymDays: setsPerDay(workouts),
    viewings,
    videos,
    books: books.map((book) => book.marks),
    newWordDays: newSenseDays(words),
  };
}

async function garminDays(
  garminRecords: StartReaders["garminRecords"],
  today: CalendarDate,
): Promise<readonly CalendarDate[]> {
  const [sleeps, summaries, activities] = await Promise.all([
    garminRecords.findSleeps(STATISTICS_EARLIEST_DATE, today),
    garminRecords.findDailySummaries(STATISTICS_EARLIEST_DATE, today),
    garminRecords.findActivities(STATISTICS_EARLIEST_DATE, today),
  ]);
  return [
    ...[...sleeps, ...summaries].map((record) => record.date),
    ...activities.map(activityDate),
  ];
}

export async function loadStart(
  readers: StartReaders,
  entries: StoredEntries,
  today: CalendarDate,
): Promise<StatisticsStart> {
  const [settings, loggedDays] = await Promise.all([
    readers.settings.load(),
    readers.dayLogs.listLoggedDates(),
  ]);
  const enteredDays = [
    ...loggedDays,
    ...enteredByHandOn({ ...entries, days: [] }),
  ];
  return statisticsStart({
    today,
    chosen: settings.statisticsFrom,
    enteredDays,
    garminDays:
      settings.statisticsFrom === null && enteredDays.length === 0
        ? await garminDays(readers.garminRecords, today)
        : [],
  });
}
