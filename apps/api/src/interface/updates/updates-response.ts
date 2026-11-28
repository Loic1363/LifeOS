import {
  type Operation,
  type OperationDetail,
  type OperationProgress,
  type SystemStatusResponse,
  type UpdatesResponse,
  operationSchema,
} from "@lifeos/contracts";
import type { SystemStatusReport } from "../../application/updates/get-system-status.js";
import { toFreshStartReset } from "../fresh-start/fresh-start-response.js";
import type {
  OperationProgress as OperationProgressRecord,
  UpdatesOverview,
} from "../../application/updates/manage-updates.js";
import type {
  OperationDetailRecord,
  OperationRecord,
} from "../../application/updates/updates-ports.js";

export function toOperation(record: OperationRecord): Operation {
  return operationSchema.parse(record);
}

function toOptionalOperation(record: OperationRecord | null): Operation | null {
  return record === null ? null : toOperation(record);
}

export function toUpdatesResponse(overview: UpdatesOverview): UpdatesResponse {
  return {
    installedVersion: overview.installedVersion,
    updaterStatus: overview.updaterStatus,
    releases: overview.releases.map((release) => ({
      version: release.version,
      tag: release.tag,
      title: release.title,
      publishedAt: release.publishedAt.toISOString(),
      notes: release.notes,
      prerelease: release.prerelease,
      sourceUrl: release.sourceUrl,
      relation: release.relation,
      refusal: release.refusal,
    })),
    releasesState: {
      status: overview.releasesState.status,
      detail: overview.releasesState.detail,
      checkedAt: overview.releasesState.checkedAt?.toISOString() ?? null,
    },
    automatic: overview.automatic,
    offer: overview.offer,
    releasesToken: { ...overview.releasesToken },
    registryTokenExpiresOn: overview.registryTokenExpiresOn,
    operation: toOptionalOperation(overview.operation),
    lastOperation: toOptionalOperation(overview.lastOperation),
    notice: toOptionalOperation(overview.notice),
  };
}

export function toOperationProgress(
  progress: OperationProgressRecord,
): OperationProgress {
  return {
    operation: toOptionalOperation(progress.operation),
    lastOperation: toOptionalOperation(progress.lastOperation),
  };
}

export function toOperationDetail(
  detail: OperationDetailRecord,
): OperationDetail {
  return { operation: toOperation(detail.operation), log: detail.log };
}

export function toSystemStatusResponse(
  report: SystemStatusReport,
): SystemStatusResponse {
  return {
    checkedAt: report.checkedAt.toISOString(),
    services: {
      state: report.services.state,
      items: report.services.items.map((item) => ({
        service: item.service,
        state: item.state,
        health:
          item.health === "healthy" ||
          item.health === "unhealthy" ||
          item.health === "starting"
            ? item.health
            : "none",
        exitCode: item.exitCode,
      })),
    },
    database: { ...report.database },
    backup: {
      state: report.backup.state,
      last:
        report.backup.last === null
          ? null
          : {
              name: report.backup.last.name,
              kind: report.backup.last.kind,
              createdAt: report.backup.last.createdAt.toISOString(),
              sizeBytes: report.backup.last.sizeBytes,
            },
      stale: report.backup.stale,
    },
    operation: {
      state: report.operation.state,
      last: toOptionalOperation(report.operation.last),
    },
    dataDisk: {
      state: report.dataDisk.state,
      freeBytes: report.dataDisk.space?.freeBytes ?? null,
      totalBytes: report.dataDisk.space?.totalBytes ?? null,
      updatesRefused: report.dataDisk.updatesRefused,
    },
    shareDisk: {
      state: report.shareDisk.state,
      configured: report.shareDisk.configured,
      freeBytes: report.shareDisk.space?.freeBytes ?? null,
      totalBytes: report.shareDisk.space?.totalBytes ?? null,
    },
    updater: { ...report.updater },
    releases: {
      state: report.releases.state,
      releasesState: {
        status: report.releases.status,
        detail: report.releases.detail,
        checkedAt: report.releases.checkedAt?.toISOString() ?? null,
      },
    },
    releasesToken: { ...report.releasesToken },
    registryToken: { ...report.registryToken },
    freshStart: {
      state: report.freshStart.state,
      last:
        report.freshStart.last === null
          ? null
          : toFreshStartReset(report.freshStart.last),
    },
  };
}
