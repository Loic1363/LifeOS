import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  StatisticsInsightsQuery,
  StatisticsInsightsResponse,
} from "@lifeos/contracts";
import { GetStatisticsInsights } from "../../application/statistics/get-statistics-insights.js";
import { statisticsInsightsQueryPipe } from "../validation/contract-pipes.js";
import { toStatisticsInsightsResponse } from "./statistics-response.js";

@Controller("statistics")
export class StatisticsController {
  constructor(
    @Inject(GetStatisticsInsights)
    private readonly getStatisticsInsights: GetStatisticsInsights,
  ) {}

  @Get("insights")
  async insights(
    @Query(statisticsInsightsQueryPipe) query: StatisticsInsightsQuery,
  ): Promise<StatisticsInsightsResponse> {
    return toStatisticsInsightsResponse(
      await this.getStatisticsInsights.execute(query.days),
    );
  }
}
