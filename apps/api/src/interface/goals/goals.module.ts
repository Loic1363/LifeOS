import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import { GetGoals } from "../../application/goals/get-goals.js";
import { GetWeekProgress } from "../../application/goals/get-week-progress.js";
import {
  GetWeeklyTargets,
  type WeeklyTargetSources,
} from "../../application/goals/get-weekly-targets.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
import {
  GARMIN_RECORD_REPOSITORY,
  type GarminRecordRepository,
} from "../../application/garmin/garmin-record-repository.js";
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
import { ListWeekProgress } from "../../application/goals/list-week-progress.js";
import { ReplaceGoals } from "../../application/goals/replace-goals.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { GoalsController } from "./goals.controller.js";
import { WeekController } from "./week.controller.js";

const DAY_LOGS_GOALS_AND_CLOCK = [DAY_LOG_REPOSITORY, GOALS_REPOSITORY, CLOCK];

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [GoalsController, WeekController],
  providers: [
    {
      provide: GetGoals,
      useFactory: (goals: GoalsRepository) => new GetGoals(goals),
      inject: [GOALS_REPOSITORY],
    },
    {
      provide: ReplaceGoals,
      useFactory: (goals: GoalsRepository) => new ReplaceGoals(goals),
      inject: [GOALS_REPOSITORY],
    },
    {
      provide: GetWeekProgress,
      useFactory: (
        dayLogs: DayLogRepository,
        goals: GoalsRepository,
        clock: Clock,
      ) => new GetWeekProgress(dayLogs, goals, clock),
      inject: DAY_LOGS_GOALS_AND_CLOCK,
    },
    {
      provide: ListWeekProgress,
      useFactory: (
        dayLogs: DayLogRepository,
        goals: GoalsRepository,
        clock: Clock,
      ) => new ListWeekProgress(dayLogs, goals, clock),
      inject: DAY_LOGS_GOALS_AND_CLOCK,
    },
    {
      provide: GetWeeklyTargets,
      useFactory: (
        dayLogs: DayLogRepository,
        goals: GoalsRepository,
        gym: GymRepository,
        series: SeriesRepository,
        videos: VideoRepository,
        books: BookRepository,
        garminRecords: GarminRecordRepository,
        clock: Clock,
      ) => {
        const sources: WeeklyTargetSources = {
          dayLogs,
          goals,
          gym,
          series,
          videos,
          books,
          garminRecords,
        };
        return new GetWeeklyTargets(sources, clock);
      },
      inject: [
        DAY_LOG_REPOSITORY,
        GOALS_REPOSITORY,
        GYM_REPOSITORY,
        SERIES_REPOSITORY,
        VIDEO_REPOSITORY,
        BOOK_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        CLOCK,
      ],
    },
  ],
})
export class GoalsModule {}
