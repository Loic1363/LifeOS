import { Controller, Get, Inject } from "@nestjs/common";
import type { HealthResponse } from "@lifeos/contracts";
import type { BuildInfo } from "../../application/about/about-ports.js";
import { CheckHealth } from "../../application/health/check-health.js";
import { BUILD_CONFIGURATION } from "../configuration/build-configuration.js";
import { toHealthResponse } from "./health-response.js";

@Controller("health")
export class HealthController {
  constructor(
    @Inject(CheckHealth) private readonly checkHealth: CheckHealth,
    @Inject(BUILD_CONFIGURATION) private readonly build: BuildInfo,
  ) {}

  @Get()
  async getHealth(): Promise<HealthResponse> {
    const report = await this.checkHealth.execute();
    return toHealthResponse(report, this.build.version);
  }
}
