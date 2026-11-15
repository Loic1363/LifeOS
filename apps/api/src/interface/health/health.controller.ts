import { Controller, Get, Inject } from "@nestjs/common";
import type { HealthResponse } from "@lifeos/contracts";
import { CheckHealth } from "../../application/health/check-health.js";
import { toHealthResponse } from "./health-response.js";

@Controller("health")
export class HealthController {
  constructor(@Inject(CheckHealth) private readonly checkHealth: CheckHealth) {}

  @Get()
  async getHealth(): Promise<HealthResponse> {
    const report = await this.checkHealth.execute();
    return toHealthResponse(report);
  }
}
