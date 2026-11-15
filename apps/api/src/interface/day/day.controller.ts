import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Put,
  Query,
} from "@nestjs/common";
import type {
  DayFields,
  DayPath,
  DayRangeQuery,
  DayRangeResponse,
  DayResponse,
  DefaultDayResponse,
} from "@lifeos/contracts";
import { ClearDay } from "../../application/day-log/clear-day.js";
import { GetDay } from "../../application/day-log/get-day.js";
import { GetDefaultDay } from "../../application/day-log/get-default-day.js";
import { ListDaySummaries } from "../../application/day-log/list-day-summaries.js";
import { ReplaceDay } from "../../application/day-log/replace-day.js";
import {
  dayInputPipe,
  dayPathPipe,
  dayRangeQueryPipe,
} from "../validation/contract-pipes.js";
import { toReplaceDayInput } from "./day-input.js";
import {
  toDayRangeResponse,
  toDayResponse,
  toDefaultDayResponse,
} from "./day-response.js";

@Controller("days")
export class DayController {
  constructor(
    @Inject(GetDay) private readonly getDay: GetDay,
    @Inject(ReplaceDay) private readonly replaceDay: ReplaceDay,
    @Inject(ClearDay) private readonly clearDay: ClearDay,
    @Inject(ListDaySummaries)
    private readonly listDaySummaries: ListDaySummaries,
    @Inject(GetDefaultDay) private readonly getDefaultDay: GetDefaultDay,
  ) {}

  @Get("default")
  getDefault(): DefaultDayResponse {
    return toDefaultDayResponse(this.getDefaultDay.execute());
  }

  @Get()
  async list(
    @Query(dayRangeQueryPipe) query: DayRangeQuery,
  ): Promise<DayRangeResponse> {
    return toDayRangeResponse(
      await this.listDaySummaries.execute(query.from, query.to),
    );
  }

  @Get(":date")
  async get(@Param(dayPathPipe) path: DayPath): Promise<DayResponse> {
    return toDayResponse(await this.getDay.execute(path.date));
  }

  @Put(":date")
  async replace(
    @Param(dayPathPipe) path: DayPath,
    @Body(dayInputPipe) fields: DayFields,
  ): Promise<DayResponse> {
    return toDayResponse(
      await this.replaceDay.execute(toReplaceDayInput(path.date, fields)),
    );
  }

  @Delete(":date")
  @HttpCode(HttpStatus.NO_CONTENT)
  async clear(@Param(dayPathPipe) path: DayPath): Promise<void> {
    await this.clearDay.execute(path.date);
  }
}
