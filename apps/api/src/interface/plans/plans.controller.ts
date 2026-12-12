import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type {
  NewPlanInput,
  Plan,
  PlanDayQuery,
  PlanDayResponse,
  PlanInput,
  PlanOccurrenceActionInput,
  PlanOccurrencePath,
  PlanOccurrenceResponse,
  PlanPresetsResponse,
  PlanPreviewInput,
  PlanPreviewResponse,
  PlanStatisticsQuery,
  PlanStatisticsResponse,
  PlanStatusInput,
  PlansResponse,
  RecordIdPath,
} from "@lifeos/contracts";
import { ActOnOccurrence } from "../../application/plans/act-on-occurrence.js";
import { GetPlanDay } from "../../application/plans/get-plan-day.js";
import { GetPlanStatistics } from "../../application/plans/get-plan-statistics.js";
import { ManagePlans } from "../../application/plans/manage-plans.js";
import { found } from "../learning/found.js";
import {
  newPlanInputPipe,
  planDayQueryPipe,
  planInputPipe,
  planOccurrenceActionInputPipe,
  planOccurrencePathPipe,
  planPreviewInputPipe,
  planStatisticsQueryPipe,
  planStatusInputPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import {
  toOccurrenceResponse,
  toPlanDayResponse,
  toPlanResponse,
  toPlansResponse,
  toPresetsResponse,
  toPreviewResponse,
  toStatisticsResponse,
} from "./plans-response.js";

@Controller("plans")
export class PlansController {
  constructor(
    @Inject(ManagePlans) private readonly plans: ManagePlans,
    @Inject(ActOnOccurrence) private readonly occurrences: ActOnOccurrence,
    @Inject(GetPlanDay) private readonly day: GetPlanDay,
    @Inject(GetPlanStatistics) private readonly statistics: GetPlanStatistics,
  ) {}

  @Get()
  async list(): Promise<PlansResponse> {
    return toPlansResponse(await this.plans.list());
  }

  @Get("presets")
  presets(): PlanPresetsResponse {
    return toPresetsResponse(this.plans.presets());
  }

  @Get("day")
  async planDay(
    @Query(planDayQueryPipe) query: PlanDayQuery,
  ): Promise<PlanDayResponse> {
    return toPlanDayResponse(await this.day.execute(query.date));
  }

  @Get("statistics")
  async planStatistics(
    @Query(planStatisticsQueryPipe) query: PlanStatisticsQuery,
  ): Promise<PlanStatisticsResponse> {
    return toStatisticsResponse(
      await this.statistics.execute(
        query.weeks === undefined ? undefined : Number(query.weeks),
      ),
    );
  }

  @Post("preview")
  @HttpCode(HttpStatus.OK)
  async preview(
    @Body(planPreviewInputPipe) input: PlanPreviewInput,
  ): Promise<PlanPreviewResponse> {
    const { planId, ...draft } = input;
    return toPreviewResponse(await this.plans.preview(draft, planId));
  }

  @Post()
  async add(@Body(newPlanInputPipe) input: NewPlanInput): Promise<Plan> {
    return toPlanResponse(found(await this.plans.add(input)));
  }

  @Put(":id")
  async update(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(planInputPipe) input: PlanInput,
  ): Promise<Plan> {
    return toPlanResponse(
      found(await this.plans.update(Number(path.id), input)),
    );
  }

  @Put(":id/status")
  async setStatus(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(planStatusInputPipe) input: PlanStatusInput,
  ): Promise<Plan> {
    return toPlanResponse(
      found(await this.plans.setStatus(Number(path.id), input.status)),
    );
  }

  @Put(":id/occurrences/:dueOn")
  async act(
    @Param(planOccurrencePathPipe) path: PlanOccurrencePath,
    @Body(planOccurrenceActionInputPipe) input: PlanOccurrenceActionInput,
  ): Promise<PlanOccurrenceResponse> {
    const view = await this.occurrences.execute(
      Number(path.id),
      path.dueOn,
      input,
    );
    return { occurrence: view === null ? null : toOccurrenceResponse(view) };
  }
}
