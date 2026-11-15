import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import { GetAlcoholFreeStretch } from "../../application/drinks/get-alcohol-free-stretch.js";
import { GetDrinkStatistics } from "../../application/drinks/get-drink-statistics.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { AlcoholFreeStretchController } from "./alcohol-free-stretch.controller.js";
import { DrinkStatisticsController } from "./drink-statistics.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [DrinkStatisticsController, AlcoholFreeStretchController],
  providers: [
    {
      provide: GetDrinkStatistics,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new GetDrinkStatistics(dayLogs, clock),
      inject: [DAY_LOG_REPOSITORY, CLOCK],
    },
    {
      provide: GetAlcoholFreeStretch,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new GetAlcoholFreeStretch(dayLogs, clock),
      inject: [DAY_LOG_REPOSITORY, CLOCK],
    },
  ],
})
export class DrinksModule {}
