import type { HealthResponse } from "@lifeos/contracts";
import type { HealthReport } from "../../application/health/health-report.js";

export function toHealthResponse(
  report: HealthReport,
  version: string,
): HealthResponse {
  return {
    status: "ok",
    version,
    database: report.databaseReachable ? "up" : "down",
  };
}
