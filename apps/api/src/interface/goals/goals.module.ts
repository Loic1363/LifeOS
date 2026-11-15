import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import { GetGoals } from "../../application/goals/get-goals.js";
import { GetWeekProgress } from "../../application/goals/get-week-progress.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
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
  ],
})
export class GoalsModule {}
