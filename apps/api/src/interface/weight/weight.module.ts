import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
import { GetWeightPlan } from "../../application/weight/get-weight-plan.js";
import { ListWeights } from "../../application/weight/list-weights.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { WeightController } from "./weight.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [WeightController],
  providers: [
    {
      provide: ListWeights,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new ListWeights(dayLogs, clock),
      inject: [DAY_LOG_REPOSITORY, CLOCK],
    },
    {
      provide: GetWeightPlan,
      useFactory: (
        dayLogs: DayLogRepository,
        goals: GoalsRepository,
        clock: Clock,
      ) => new GetWeightPlan(dayLogs, goals, clock),
      inject: [DAY_LOG_REPOSITORY, GOALS_REPOSITORY, CLOCK],
    },
  ],
})
export class WeightModule {}
