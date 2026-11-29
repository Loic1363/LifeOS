import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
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
import { ActOnOccurrence } from "../../application/plans/act-on-occurrence.js";
import { GetPlanDay } from "../../application/plans/get-plan-day.js";
import { GetPlanStatistics } from "../../application/plans/get-plan-statistics.js";
import { ManagePlans } from "../../application/plans/manage-plans.js";
import {
  PLAN_REPOSITORY,
  type PlanRepository,
} from "../../application/plans/plan-repository.js";
import { PlanTimelines } from "../../application/plans/plan-timelines.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { PlanTimelinesModule } from "./plan-timelines.module.js";
import { PlansController } from "./plans.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule, PlanTimelinesModule],
  controllers: [PlansController],
  providers: [
    {
      provide: ManagePlans,
      useFactory: (
        plans: PlanRepository,
        timelines: PlanTimelines,
        gym: GymRepository,
        series: SeriesRepository,
        books: BookRepository,
        clock: Clock,
      ) => new ManagePlans(plans, timelines, { gym, series, books }, clock),
      inject: [
        PLAN_REPOSITORY,
        PlanTimelines,
        GYM_REPOSITORY,
        SERIES_REPOSITORY,
        BOOK_REPOSITORY,
        CLOCK,
      ],
    },
    {
      provide: ActOnOccurrence,
      useFactory: (
        plans: PlanRepository,
        timelines: PlanTimelines,
        clock: Clock,
      ) => new ActOnOccurrence(plans, timelines, clock),
      inject: [PLAN_REPOSITORY, PlanTimelines, CLOCK],
    },
    {
      provide: GetPlanDay,
      useFactory: (timelines: PlanTimelines, clock: Clock) =>
        new GetPlanDay(timelines, clock),
      inject: [PlanTimelines, CLOCK],
    },
    {
      provide: GetPlanStatistics,
      useFactory: (timelines: PlanTimelines, clock: Clock) =>
        new GetPlanStatistics(timelines, clock),
      inject: [PlanTimelines, CLOCK],
    },
  ],
})
export class PlansModule {}
