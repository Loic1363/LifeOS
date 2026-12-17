import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  StatisticsAftermathQuery,
  StatisticsAftermathResponse,
  StatisticsBestDaysQuery,
  StatisticsBestDaysResponse,
  StatisticsDriversQuery,
  StatisticsDriversResponse,
  StatisticsProgressResponse,
} from "@lifeos/contracts";
import { ReadDaysSinceStart } from "../../application/statistics/read-days-since-start.js";
import {
  statisticsAftermathQueryPipe,
  statisticsBestDaysQueryPipe,
  statisticsDriversQueryPipe,
} from "../validation/contract-pipes.js";
import {
  toAftermathResponse,
  toBestDaysResponse,
  toDriversResponse,
  toProgressResponse,
} from "./statistics-readings-response.js";

@Controller("statistics")
export class StatisticsReadingsController {
  constructor(
    @Inject(ReadDaysSinceStart)
    private readonly days: ReadDaysSinceStart,
  ) {}

  @Get("drivers")
  async drivers(
    @Query(statisticsDriversQueryPipe) { measure }: StatisticsDriversQuery,
  ): Promise<StatisticsDriversResponse> {
    return toDriversResponse(await this.days.drivers(measure));
  }

  @Get("best-days")
  async bestDays(
    @Query(statisticsBestDaysQueryPipe) { measure }: StatisticsBestDaysQuery,
  ): Promise<StatisticsBestDaysResponse> {
    return toBestDaysResponse(await this.days.bestDays(measure));
  }

  @Get("aftermath")
  async aftermath(
    @Query(statisticsAftermathQueryPipe)
    { trigger, outcomes }: StatisticsAftermathQuery,
  ): Promise<StatisticsAftermathResponse> {
    return toAftermathResponse(await this.days.aftermath(trigger, outcomes));
  }

  @Get("progress")
  async progress(): Promise<StatisticsProgressResponse> {
    return toProgressResponse(await this.days.progress());
  }
}
