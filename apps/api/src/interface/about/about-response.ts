import type { AboutResponse } from "@lifeos/contracts";
import type { AboutReport } from "../../application/about/get-about.js";

export function toAboutResponse(report: AboutReport): AboutResponse {
  return {
    version: report.build.version,
    releaseDate: report.build.releaseDate,
    commit: report.build.commit,
    migration: {
      latest: report.migration.latest,
      applied: report.migration.applied,
    },
    timeZone: report.timeZone,
    lastBackup:
      report.lastBackup === null
        ? null
        : {
            name: report.lastBackup.name,
            kind: report.lastBackup.kind,
            createdAt: report.lastBackup.createdAt.toISOString(),
            sizeBytes: report.lastBackup.sizeBytes,
          },
    backupStale: report.backupStale,
  };
}
