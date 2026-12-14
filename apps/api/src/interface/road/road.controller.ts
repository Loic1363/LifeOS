import { Controller, Get, Inject, Param } from "@nestjs/common";
import type { DayPath, RoadDayResponse } from "@lifeos/contracts";
import { GetRoadDay } from "../../application/road/get-road-day.js";
import { dayPathPipe } from "../validation/contract-pipes.js";
import { toRoadDayResponse } from "./road-response.js";

@Controller("road")
export class RoadController {
  constructor(
    @Inject(GetRoadDay)
    private readonly getRoadDay: GetRoadDay,
  ) {}

  @Get("day/:date")
  async day(@Param(dayPathPipe) path: DayPath): Promise<RoadDayResponse> {
    return toRoadDayResponse(await this.getRoadDay.execute(path.date));
  }
}
