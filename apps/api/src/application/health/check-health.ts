import type { DatabaseProbe } from "./database-probe.js";
import type { HealthReport } from "./health-report.js";

export class CheckHealth {
  constructor(private readonly databaseProbe: DatabaseProbe) {}

  async execute(): Promise<HealthReport> {
    const databaseReachable = await this.databaseProbe.isReachable();
    return { databaseReachable };
  }
}
