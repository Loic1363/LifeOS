import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  FRESH_START_REPOSITORY,
  type FreshStartRepository,
} from "../../application/fresh-start/fresh-start-repository.js";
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
import { PlanHistorySinceLastReset } from "../../application/plans/plan-history-start.js";
import {
  PLAN_REPOSITORY,
  type PlanRepository,
} from "../../application/plans/plan-repository.js";
import { PlanTimelines } from "../../application/plans/plan-timelines.js";
import { SettlePlans } from "../../application/plans/settle-plans.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  providers: [
    {
      provide: PlanTimelines,
      useFactory: (
        plans: PlanRepository,
        gym: GymRepository,
        garminRecords: GarminRecordRepository,
        series: SeriesRepository,
        books: BookRepository,
        freshStart: FreshStartRepository,
      ) =>
        new PlanTimelines(
          plans,
          { gym, garminRecords, series, books },
          new PlanHistorySinceLastReset(freshStart),
        ),
      inject: [
        PLAN_REPOSITORY,
        GYM_REPOSITORY,
        GARMIN_RECORD_REPOSITORY,
        SERIES_REPOSITORY,
        BOOK_REPOSITORY,
        FRESH_START_REPOSITORY,
      ],
    },
    {
      provide: SettlePlans,
      useFactory: (
        plans: PlanRepository,
        timelines: PlanTimelines,
        clock: Clock,
      ) => new SettlePlans(plans, timelines, clock),
      inject: [PLAN_REPOSITORY, PlanTimelines, CLOCK],
    },
  ],
  exports: [PlanTimelines, SettlePlans],
})
export class PlanTimelinesModule {}
