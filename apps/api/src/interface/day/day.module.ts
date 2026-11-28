import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import { ClearDay } from "../../application/day-log/clear-day.js";
import {
  DAY_LOG_REPOSITORY,
  type DayLogRepository,
} from "../../application/day-log/day-log-repository.js";
import { GetDay } from "../../application/day-log/get-day.js";
import { GetDefaultDay } from "../../application/day-log/get-default-day.js";
import { GetStreak } from "../../application/day-log/get-streak.js";
import { ListDaySummaries } from "../../application/day-log/list-day-summaries.js";
import { ReplaceDay } from "../../application/day-log/replace-day.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { DayController } from "./day.controller.js";
import { StreakController } from "./streak.controller.js";

const DAY_LOGS_AND_CLOCK = [DAY_LOG_REPOSITORY, CLOCK];

import {
  TRACKING_START_READER,
  type TrackingStartReader,
} from "../../application/fresh-start/tracking-start-reader.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [DayController, StreakController],
  providers: [
    {
      provide: GetDay,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new GetDay(dayLogs, clock),
      inject: DAY_LOGS_AND_CLOCK,
    },
    {
      provide: ReplaceDay,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new ReplaceDay(dayLogs, clock),
      inject: DAY_LOGS_AND_CLOCK,
    },
    {
      provide: ClearDay,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new ClearDay(dayLogs, clock),
      inject: DAY_LOGS_AND_CLOCK,
    },
    {
      provide: ListDaySummaries,
      useFactory: (dayLogs: DayLogRepository, clock: Clock) =>
        new ListDaySummaries(dayLogs, clock),
      inject: DAY_LOGS_AND_CLOCK,
    },
    {
      provide: GetStreak,
      useFactory: (
        dayLogs: DayLogRepository,
        clock: Clock,
        trackingStart: TrackingStartReader,
      ) => new GetStreak(dayLogs, clock, trackingStart),
      inject: [...DAY_LOGS_AND_CLOCK, TRACKING_START_READER],
    },
    {
      provide: GetDefaultDay,
      useFactory: (clock: Clock) => new GetDefaultDay(clock),
      inject: [CLOCK],
    },
  ],
})
export class DayModule {}
