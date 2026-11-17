import { Controller, Get, Inject } from "@nestjs/common";
import type {
  AchievementsResponse,
  CharacterResponse,
} from "@lifeos/contracts";
import { GetMilestones } from "../../application/milestones/get-milestones.js";
import {
  toAchievementsResponse,
  toCharacterResponse,
} from "./milestones-response.js";

@Controller("milestones")
export class MilestonesController {
  constructor(
    @Inject(GetMilestones) private readonly getMilestones: GetMilestones,
  ) {}

  @Get("character")
  async character(): Promise<CharacterResponse> {
    return toCharacterResponse(await this.getMilestones.character());
  }

  @Get("achievements")
  async achievements(): Promise<AchievementsResponse> {
    return toAchievementsResponse(await this.getMilestones.achievements());
  }
}
