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
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  VIDEO_REPOSITORY,
  type VideoRepository,
} from "../../application/learning/video-repository.js";
import { CurrentPlanTimelines } from "../../application/plans/current-plan-timelines.js";
import { PlanTimelines } from "../../application/plans/plan-timelines.js";
import type { ScoreRepositories } from "../../application/score/score-sources.js";

export const SCORE_REPOSITORIES = Symbol("ScoreRepositories");

export const scoreRepositoriesProvider = {
  provide: SCORE_REPOSITORIES,
  useFactory: (
    dayLogs: DayLogRepository,
    garminRecords: GarminRecordRepository,
    goals: GoalsRepository,
    gym: GymRepository,
    series: SeriesRepository,
    videos: VideoRepository,
    books: BookRepository,
    vocabulary: VocabularyRepository,
    plans: PlanTimelines,
    clock: Clock,
  ): ScoreRepositories => ({
    dayLogs,
    garminRecords,
    goals,
    gym,
    series,
    videos,
    books,
    vocabulary,
    plans: new CurrentPlanTimelines(plans, clock),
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
    PlanTimelines,
    CLOCK,
  ],
};
