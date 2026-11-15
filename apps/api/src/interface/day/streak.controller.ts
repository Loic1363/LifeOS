import { Controller, Get, Inject } from "@nestjs/common";
import type { StreakResponse } from "@lifeos/contracts";
import { GetStreak } from "../../application/day-log/get-streak.js";
import { toStreakResponse } from "./day-response.js";

@Controller("streak")
export class StreakController {
  constructor(@Inject(GetStreak) private readonly getStreak: GetStreak) {}

  @Get()
  async get(): Promise<StreakResponse> {
    return toStreakResponse(await this.getStreak.execute());
  }
}
