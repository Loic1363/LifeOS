import { Controller, Get, Inject, Query } from "@nestjs/common";
import type { SocialQuery, SocialResponse } from "@lifeos/contracts";
import { GetSocialOverview } from "../../application/social/get-social-overview.js";
import { socialQueryPipe } from "../validation/contract-pipes.js";
import { toSocialResponse } from "./social-response.js";

@Controller("social")
export class SocialController {
  constructor(
    @Inject(GetSocialOverview)
    private readonly getSocialOverview: GetSocialOverview,
  ) {}

  @Get()
  async overview(
    @Query(socialQueryPipe) query: SocialQuery,
  ): Promise<SocialResponse> {
    return toSocialResponse(await this.getSocialOverview.execute(query.date));
  }
}
