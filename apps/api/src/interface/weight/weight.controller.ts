import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  WeightPlanResponse,
  WeightRangeQuery,
  WeightsResponse,
} from "@lifeos/contracts";
import { GetWeightPlan } from "../../application/weight/get-weight-plan.js";
import { ListWeights } from "../../application/weight/list-weights.js";
import { weightRangeQueryPipe } from "../validation/contract-pipes.js";
import { toWeightPlanResponse, toWeightsResponse } from "./weight-response.js";

@Controller()
export class WeightController {
  constructor(
    @Inject(ListWeights) private readonly listWeights: ListWeights,
    @Inject(GetWeightPlan) private readonly getWeightPlan: GetWeightPlan,
  ) {}

  @Get("weights")
  async list(
    @Query(weightRangeQueryPipe) query: WeightRangeQuery,
  ): Promise<WeightsResponse> {
    return toWeightsResponse(
      await this.listWeights.execute(query.from, query.to),
    );
  }

  @Get("weight-plan")
  async plan(): Promise<WeightPlanResponse> {
    return toWeightPlanResponse(await this.getWeightPlan.execute());
  }
}
