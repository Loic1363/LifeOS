import { Controller, Get, Inject, Param, Query } from "@nestjs/common";
import type {
  AreaInsightsResponse,
  InsightsPath,
  InsightsQuery,
} from "@lifeos/contracts";
import { GetAreaInsights } from "../../application/insights/get-area-insights.js";
import { ChooseLanguage } from "../../application/settings/choose-language.js";
import {
  insightsPathPipe,
  insightsQueryPipe,
} from "../validation/contract-pipes.js";
import { toAreaInsightsResponse } from "./insights-response.js";

@Controller("insights")
export class InsightsController {
  constructor(
    @Inject(GetAreaInsights)
    private readonly getAreaInsights: GetAreaInsights,
    @Inject(ChooseLanguage) private readonly chooseLanguage: ChooseLanguage,
  ) {}

  @Get(":area")
  async area(
    @Param(insightsPathPipe) path: InsightsPath,
    @Query(insightsQueryPipe) query: InsightsQuery,
  ): Promise<AreaInsightsResponse> {
    return toAreaInsightsResponse(
      await this.getAreaInsights.execute(
        path.area,
        await this.chooseLanguage.execute(query.language),
        query.date,
      ),
    );
  }
}
