import { Controller, Get, Inject, Param } from "@nestjs/common";
import type { DayPath, DrinkStatisticsResponse } from "@lifeos/contracts";
import { GetDrinkStatistics } from "../../application/drinks/get-drink-statistics.js";
import { dayPathPipe } from "../validation/contract-pipes.js";
import { toDrinkStatisticsResponse } from "./drink-statistics-response.js";

@Controller("drink-statistics")
export class DrinkStatisticsController {
  constructor(
    @Inject(GetDrinkStatistics)
    private readonly getDrinkStatistics: GetDrinkStatistics,
  ) {}

  @Get(":date")
  async get(
    @Param(dayPathPipe) path: DayPath,
  ): Promise<DrinkStatisticsResponse> {
    return toDrinkStatisticsResponse(
      await this.getDrinkStatistics.execute(path.date),
    );
  }
}
