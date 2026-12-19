import { type InjectionToken, Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import {
  GARMIN_RECORD_REPOSITORY,
  type GarminRecordRepository,
} from "../../application/garmin/garmin-record-repository.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
import {
  GYM_REPOSITORY,
  type GymRepository,
} from "../../application/gym/gym-repository.js";
import {
  BOOK_REPOSITORY,
  type BookRepository,
} from "../../application/learning/book-repository.js";
import {
  SERIES_REPOSITORY,
  type SeriesRepository,
} from "../../application/learning/series-repository.js";
import {
  VIDEO_REPOSITORY,
  type VideoRepository,
} from "../../application/learning/video-repository.js";
import {
  VOCABULARY_REPOSITORY,
  type VocabularyRepository,
} from "../../application/learning/vocabulary-repository.js";
import { ChooseLanguage } from "../../application/settings/choose-language.js";
import {
  SETTINGS_REPOSITORY,
  type SettingsRepository,
} from "../../application/settings/settings-repository.js";
import { ChangeStatisticsStart } from "../../application/statistics/change-statistics-start.js";
import {
  GetStatisticsInsights,
  type StatisticsReaders,
} from "../../application/statistics/get-statistics-insights.js";
import { GetStatisticsStart } from "../../application/statistics/get-statistics-start.js";
import { ManageStatisticsCharts } from "../../application/statistics/manage-statistics-charts.js";
import { ReadDaysSinceStart } from "../../application/statistics/read-days-since-start.js";
import {
  STATISTICS_CHART_REPOSITORY,
  type StatisticsChartRepository,
} from "../../application/statistics/statistics-chart-repository.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { StatisticsChartsController } from "./statistics-charts.controller.js";
import { StatisticsReadingsController } from "./statistics-readings.controller.js";
import { StatisticsController } from "./statistics.controller.js";

const STATISTICS_READERS: InjectionToken = Symbol("StatisticsReaders");

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [
    StatisticsController,
    StatisticsReadingsController,
    StatisticsChartsController,
  ],
  providers: [
    {
      provide: ChooseLanguage,
      useFactory: (settings: SettingsRepository) =>
        new ChooseLanguage(settings),
      inject: [SETTINGS_REPOSITORY],
    },
    {
      provide: STATISTICS_READERS,
      useFactory: (
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        goals: GoalsRepository,
        gym: GymRepository,
        series: SeriesRepository,
        videos: VideoRepository,
        books: BookRepository,
        vocabulary: VocabularyRepository,
        settings: SettingsRepository,
      ): StatisticsReaders => ({
        dayLogs,
        garminRecords,
        goals,
        gym,
        series,
        videos,
        books,
        vocabulary,
        settings,
      }),
      inject: [
        DAY_LOG_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        GOALS_REPOSITORY,
        GYM_REPOSITORY,
        SERIES_REPOSITORY,
        VIDEO_REPOSITORY,
        BOOK_REPOSITORY,
        VOCABULARY_REPOSITORY,
        SETTINGS_REPOSITORY,
      ],
    },
    {
      provide: GetStatisticsInsights,
      useFactory: (readers: StatisticsReaders, clock: Clock) =>
        new GetStatisticsInsights(readers, clock),
      inject: [STATISTICS_READERS, CLOCK],
    },
    {
      provide: ReadDaysSinceStart,
      useFactory: (readers: StatisticsReaders, clock: Clock) =>
        new ReadDaysSinceStart(readers, clock),
      inject: [STATISTICS_READERS, CLOCK],
    },
    {
      provide: GetStatisticsStart,
      useFactory: (readers: StatisticsReaders, clock: Clock) =>
        new GetStatisticsStart(readers, clock),
      inject: [STATISTICS_READERS, CLOCK],
    },
    {
      provide: ChangeStatisticsStart,
      useFactory: (settings: SettingsRepository, clock: Clock) =>
        new ChangeStatisticsStart(settings, clock),
      inject: [SETTINGS_REPOSITORY, CLOCK],
    },
    {
      provide: ManageStatisticsCharts,
      useFactory: (charts: StatisticsChartRepository) =>
        new ManageStatisticsCharts(charts),
      inject: [STATISTICS_CHART_REPOSITORY],
    },
  ],
})
export class StatisticsModule {}
