import { Controller, Get, HttpCode, Inject, Post, Query } from "@nestjs/common";
import type {
  GarminActivitiesQuery,
  GarminActivitiesResponse,
  GarminDayRangeQuery,
  GarminDaysResponse,
  GarminStatusResponse,
  GarminSyncResponse,
  RunningWeeksQuery,
  RunningWeeksResponse,
} from "@lifeos/contracts";
import { GetGarminStatus } from "../../application/garmin/get-garmin-status.js";
import { ListGarminActivities } from "../../application/garmin/list-garmin-activities.js";
import { ListGarminDays } from "../../application/garmin/list-garmin-days.js";
import { ListRunningWeeks } from "../../application/garmin/list-running-weeks.js";
import { SyncGarmin } from "../../application/garmin/sync-garmin.js";
import {
  garminActivitiesQueryPipe,
  garminDayRangeQueryPipe,
  runningWeeksQueryPipe,
} from "../validation/contract-pipes.js";
import {
  toGarminActivitiesResponse,
  toGarminDaysResponse,
  toGarminStatusResponse,
  toGarminSyncResponse,
  toRunningWeeksResponse,
} from "./garmin-response.js";

const ACCEPTED = 202;

@Controller("garmin")
export class GarminController {
  constructor(
    @Inject(SyncGarmin) private readonly syncGarmin: SyncGarmin,
    @Inject(GetGarminStatus) private readonly getGarminStatus: GetGarminStatus,
    @Inject(ListGarminDays) private readonly listGarminDays: ListGarminDays,
    @Inject(ListGarminActivities)
    private readonly listGarminActivities: ListGarminActivities,
    @Inject(ListRunningWeeks)
    private readonly listRunningWeeks: ListRunningWeeks,
  ) {}

  @Get("status")
  async status(): Promise<GarminStatusResponse> {
    return toGarminStatusResponse(await this.getGarminStatus.execute());
  }

  @Post("sync")
  @HttpCode(ACCEPTED)
  async sync(): Promise<GarminSyncResponse> {
    const started = await this.syncGarmin.start("manual");
    return toGarminSyncResponse(started.entry);
  }

  @Get("days")
  async days(
    @Query(garminDayRangeQueryPipe) query: GarminDayRangeQuery,
  ): Promise<GarminDaysResponse> {
    return toGarminDaysResponse(
      await this.listGarminDays.execute(query.from, query.to),
    );
  }

  @Get("activities")
  async activities(
    @Query(garminActivitiesQueryPipe) query: GarminActivitiesQuery,
  ): Promise<GarminActivitiesResponse> {
    return toGarminActivitiesResponse(
      await this.listGarminActivities.execute(
        query.from,
        query.to,
        query.runs === "true",
      ),
    );
  }

  @Get("running-weeks")
  async runningWeeks(
    @Query(runningWeeksQueryPipe) query: RunningWeeksQuery,
  ): Promise<RunningWeeksResponse> {
    return toRunningWeeksResponse(
      await this.listRunningWeeks.execute(query.from, query.to, query.through),
    );
  }
}
