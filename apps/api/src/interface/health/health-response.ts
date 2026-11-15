import type { HealthResponse } from "@lifeos/contracts";
import type { HealthReport } from "../../application/health/health-report.js";

export function toHealthResponse(report: HealthReport): HealthResponse {
  return {
    status: "ok",
    database: report.databaseReachable ? "up" : "down",
  };
}
