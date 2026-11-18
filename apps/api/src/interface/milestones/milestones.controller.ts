import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from "@nestjs/common";
import type {
  AchievementsResponse,
  CharacterResponse,
  CoinsResponse,
  GainsResponse,
  GainsShownRequest,
} from "@lifeos/contracts";
import { GetMilestones } from "../../application/milestones/get-milestones.js";
import { GetRewards } from "../../application/milestones/get-rewards.js";
import { MarkGainsShown } from "../../application/milestones/mark-gains-shown.js";
import { gainsShownPipe } from "../validation/contract-pipes.js";
import {
  toAchievementsResponse,
  toCharacterResponse,
  toCoinsResponse,
  toGainsResponse,
} from "./milestones-response.js";

@Controller("milestones")
export class MilestonesController {
  constructor(
    @Inject(GetMilestones) private readonly getMilestones: GetMilestones,
    @Inject(GetRewards) private readonly getRewards: GetRewards,
    @Inject(MarkGainsShown) private readonly markGainsShown: MarkGainsShown,
  ) {}

  @Get("character")
  async character(): Promise<CharacterResponse> {
    return toCharacterResponse(await this.getMilestones.character());
  }

  @Get("achievements")
  async achievements(): Promise<AchievementsResponse> {
    return toAchievementsResponse(await this.getMilestones.achievements());
  }

  @Get("coins")
  async coins(): Promise<CoinsResponse> {
    return toCoinsResponse(await this.getRewards.coins());
  }

  @Get("gains")
  async gains(): Promise<GainsResponse> {
    return toGainsResponse(await this.getRewards.gains());
  }

  @Post("gains/shown")
  @HttpCode(HttpStatus.NO_CONTENT)
  async gainsShown(
    @Body(gainsShownPipe) shown: GainsShownRequest,
  ): Promise<void> {
    await this.markGainsShown.execute(shown);
  }
}
