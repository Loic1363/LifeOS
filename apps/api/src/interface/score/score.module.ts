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
  VOCABULARY_REPOSITORY,
  type VocabularyRepository,
} from "../../application/learning/vocabulary-repository.js";
import { GetScore } from "../../application/score/get-score.js";
import { ListScoreHistory } from "../../application/score/list-score-history.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { ScoreController } from "./score.controller.js";

const SCORE_REPOSITORIES = Symbol("ScoreRepositories");

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [ScoreController],
  providers: [
    {
      provide: SCORE_REPOSITORIES,
      useFactory: (
        dayLogs: DayLogRepository,
        garminRecords: GarminRecordRepository,
        goals: GoalsRepository,
        gym: GymRepository,
        series: SeriesRepository,
        books: BookRepository,
        vocabulary: VocabularyRepository,
      ): ScoreRepositories => ({
        dayLogs,
        garminRecords,
        goals,
        gym,
        series,
        books,
        vocabulary,
      }),
      inject: [
        DAY_LOG_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        GOALS_REPOSITORY,
        GYM_REPOSITORY,
        SERIES_REPOSITORY,
        BOOK_REPOSITORY,
        VOCABULARY_REPOSITORY,
      ],
    },
    {
      provide: GetScore,
      useFactory: (repositories: ScoreRepositories, clock: Clock) =>
        new GetScore(repositories, clock),
      inject: [SCORE_REPOSITORIES, CLOCK],
    },
    {
      provide: ListScoreHistory,
      useFactory: (repositories: ScoreRepositories, clock: Clock) =>
        new ListScoreHistory(repositories, clock),
      inject: [SCORE_REPOSITORIES, CLOCK],
    },
  ],
})
export class ScoreModule {}
