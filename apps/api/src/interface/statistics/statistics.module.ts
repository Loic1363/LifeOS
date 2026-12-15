import { Module } from "@nestjs/common";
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
import { GetStatisticsInsights } from "../../application/statistics/get-statistics-insights.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { StatisticsController } from "./statistics.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [StatisticsController],
  providers: [
    {
      provide: GetStatisticsInsights,
      useFactory: (
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        goals: GoalsRepository,
        gym: GymRepository,
        series: SeriesRepository,
        videos: VideoRepository,
        books: BookRepository,
        vocabulary: VocabularyRepository,
        clock: Clock,
      ) =>
        new GetStatisticsInsights(
          {
            dayLogs,
            garminRecords,
            goals,
            gym,
            series,
            videos,
            books,
            vocabulary,
          },
          clock,
        ),
      inject: [
        DAY_LOG_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        GOALS_REPOSITORY,
        GYM_REPOSITORY,
        SERIES_REPOSITORY,
        VIDEO_REPOSITORY,
        BOOK_REPOSITORY,
        VOCABULARY_REPOSITORY,
        CLOCK,
      ],
    },
  ],
})
export class StatisticsModule {}
