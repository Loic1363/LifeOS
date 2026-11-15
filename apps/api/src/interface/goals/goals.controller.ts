import { Body, Controller, Get, Inject, Put } from "@nestjs/common";
import type { GoalsResponse } from "@lifeos/contracts";
import { GetGoals } from "../../application/goals/get-goals.js";
import { ReplaceGoals } from "../../application/goals/replace-goals.js";
import { goalsPipe } from "../validation/contract-pipes.js";
import { toGoalsDraft, toGoalsResponse } from "./goals-mapping.js";
@Controller("goals")
export class GoalsController {
  constructor(
    @Inject(GetGoals) private readonly getGoals: GetGoals,
    @Inject(ReplaceGoals) private readonly replaceGoals: ReplaceGoals,
  ) {}

  @Get()
  async get(): Promise<GoalsResponse> {
    return toGoalsResponse(await this.getGoals.execute());
  }

  @Put()
  async replace(@Body(goalsPipe) goals: GoalsResponse): Promise<GoalsResponse> {
    return toGoalsResponse(
      await this.replaceGoals.execute(toGoalsDraft(goals)),
    );
  }
}
