import { Controller, Get, Inject, Param, Query } from "@nestjs/common";
import type {
  WeekPath,
  WeekProgressQuery,
  WeekProgressResponse,
  WeekRangeQuery,
  WeekRangeResponse,
} from "@lifeos/contracts";
import { GetWeekProgress } from "../../application/goals/get-week-progress.js";
import { ListWeekProgress } from "../../application/goals/list-week-progress.js";
import {
  weekPathPipe,
  weekProgressQueryPipe,
  weekRangeQueryPipe,
} from "../validation/contract-pipes.js";
import {
  toWeekProgressResponse,
  toWeekRangeResponse,
} from "./goals-mapping.js";

@Controller("weeks")
export class WeekController {
  constructor(
    @Inject(GetWeekProgress)
    private readonly getWeekProgress: GetWeekProgress,
    @Inject(ListWeekProgress)
    private readonly listWeekProgress: ListWeekProgress,
  ) {}

  @Get()
  async list(
    @Query(weekRangeQueryPipe) query: WeekRangeQuery,
  ): Promise<WeekRangeResponse> {
    return toWeekRangeResponse(
      await this.listWeekProgress.execute(query.from, query.to),
    );
  }

  @Get(":isoWeek")
  async get(
    @Param(weekPathPipe) path: WeekPath,
    @Query(weekProgressQueryPipe) query: WeekProgressQuery,
  ): Promise<WeekProgressResponse> {
    return toWeekProgressResponse(
      await this.getWeekProgress.execute(path.isoWeek, query.through),
    );
  }
}
