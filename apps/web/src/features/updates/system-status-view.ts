import type {
  CheckState,
  Operation,
  ServiceState,
  SystemStatusResponse,
} from "@lifeos/contracts";
import {
  formatBytes,
  formatDaysLeft,
  formatDriveSpace,
  formatFileDate,
  formatTimeAgo,
} from "../../style";
import { lastResetAction, lastResetStatus } from "../settings/fresh-start-view";
import { isRestore } from "./updates-view";

export interface StatusRow {
  readonly key: string;
  readonly state: CheckState;
  readonly title: string;
  readonly detail: string;
  readonly action?: string;
}

const ORDER: readonly CheckState[] = ["problem", "warning", "unknown", "ok"];

const BACKUP_KIND_WORDS: Readonly<Record<string, string>> = {
  daily: "daily",
  manual: "taken by hand",
  "pre-migration": "before a migration",
  "pre-update": "before an update",
  "pre-reset": "before a fresh start",
};

function withAction(
  row: Omit<StatusRow, "action">,
  action: string | null,
): StatusRow {
  return action === null ? row : { ...row, action };
}

export function serviceText(service: ServiceState): string {
  if (service.state === "exited") {
    return service.exitCode === 0
      ? `${service.service}: done`
      : `${service.service}: stopped with the exit code ${String(service.exitCode)}`;
  }
  return service.health === "none"
    ? `${service.service}: ${service.state}`
    : `${service.service}: ${service.state}, ${service.health}`;
}

function servicesRow(status: SystemStatusResponse): StatusRow {
  const { state, items } = status.services;
  const failing = items.filter(
    (item) =>
      (item.state === "exited" && item.exitCode !== 0) ||
      (item.state !== "exited" && item.state !== "running") ||
      item.health === "unhealthy",
  );
  const detail =
    state === "unknown"
      ? "The services cannot be read while the updater does not answer."
      : failing.length > 0
        ? `${failing.map(serviceText).join("; ")}.`
        : `All ${String(items.length)} services run as they should.`;
  return withAction(
    { key: "services", state, title: "Services", detail },
    state === "problem"
      ? 'Look at the details of the last operation in Versions. If a service stays down, restart LifeOS from the command line (runbook, "Every day").'
      : null,
  );
}

function databaseRow(status: SystemStatusResponse): StatusRow {
  return withAction(
    {
      key: "database",
      state: status.database.state,
      title: "Database",
      detail: status.database.up
        ? "The database answers."
        : "The database does not answer.",
    },
    status.database.up
      ? null
      : 'Restart LifeOS from the command line (runbook, "Every day").',
  );
}

function backupRow(status: SystemStatusResponse, now: Date): StatusRow {
  const last = status.backup.last;
  if (last === null) {
    return {
      key: "backup",
      state: status.backup.state,
      title: "Last backup",
      detail: "No backup has been taken yet.",
      action: 'Take one from the command line (runbook, "Backups").',
    };
  }
  const created = new Date(last.createdAt);
  return withAction(
    {
      key: "backup",
      state: status.backup.state,
      title: "Last backup",
      detail: `${formatFileDate(created)} (${formatTimeAgo(created, now)}), ${BACKUP_KIND_WORDS[last.kind] ?? last.kind}, ${formatBytes(last.sizeBytes)}.`,
    },
    status.backup.stale
      ? 'The last backup is more than 36 hours old: check the backup service (runbook, "Backups").'
      : null,
  );
}

function operationRow(status: SystemStatusResponse): StatusRow {
  const last = status.operation.last;
  if (last === null) {
    return {
      key: "operation",
      state: status.operation.state,
      title: "Last update or rollback",
      detail: "No update or rollback yet.",
    };
  }
  const when = formatFileDate(new Date(last.finishedAt ?? last.startedAt));
  const detail = isRestore(last)
    ? restoreDetail(last, when)
    : updateDetail(last, when);
  return withAction(
    {
      key: "operation",
      state: status.operation.state,
      title: "Last update or rollback",
      detail,
    },
    status.operation.state === "ok"
      ? null
      : "Open it in Versions to see its steps and logs.",
  );
}

function restoreDetail(last: Operation, when: string): string {
  switch (last.state) {
    case "succeeded":
      return `The fresh start was undone on ${when}.`;
    case "running":
      return "The fresh start is being undone.";
    default:
      return `Undo of the fresh start, ${when}: ${last.reason ?? "it did not succeed"}`;
  }
}

function updateDetail(last: Operation, when: string): string {
  return last.state === "succeeded"
    ? `LifeOS ${last.toVersion} was installed on ${when}.${last.failure === null ? "" : ` ${last.reason ?? ""}`}`
    : last.state === "running"
      ? `LifeOS ${last.toVersion} is being installed.`
      : `${last.toVersion}, ${when}: ${last.reason ?? "it did not succeed"}`;
}

function dataDiskRow(status: SystemStatusResponse): StatusRow {
  const disk = status.dataDisk;
  const detail =
    disk.freeBytes === null || disk.totalBytes === null
      ? "The free space of the LifeOS disk could not be read."
      : `${formatDriveSpace(disk.freeBytes, disk.totalBytes)} on the disk of the LifeOS data, which also holds Docker's images.`;
  return withAction(
    {
      key: "dataDisk",
      state: disk.state,
      title: "Free space of the LifeOS data",
      detail,
    },
    disk.updatesRefused
      ? 'Updates are refused below 3 GB free. Remove the images of old versions (runbook, "Disk space").'
      : disk.state === "warning"
        ? 'Space is getting short: remove the images of old versions soon (runbook, "Disk space").'
        : null,
  );
}

function shareDiskRow(status: SystemStatusResponse): StatusRow {
  const disk = status.shareDisk;
  const detail = !disk.configured
    ? "Files is not set up on this server."
    : disk.freeBytes === null || disk.totalBytes === null
      ? "The free space of the share could not be read."
      : `${formatDriveSpace(disk.freeBytes, disk.totalBytes)} on the share of Files.`;
  return withAction(
    {
      key: "shareDisk",
      state: disk.state,
      title: "Free space of the share",
      detail,
    },
    disk.state === "problem" || disk.state === "warning"
      ? "Free space on the share, for example by emptying the trash of Files."
      : null,
  );
}

function updaterRow(status: SystemStatusResponse): StatusRow {
  const texts = {
    reachable: "The updater answers.",
    unreachable: "The updater does not answer.",
    "not-configured": "This LifeOS runs without its updater.",
  } as const;
  return withAction(
    {
      key: "updater",
      state: status.updater.state,
      title: "Updater",
      detail: texts[status.updater.status],
    },
    status.updater.status === "unreachable"
      ? 'Restart LifeOS from the command line; the updater starts with it (runbook, "Every day").'
      : null,
  );
}

function releasesRow(status: SystemStatusResponse, now: Date): StatusRow {
  const { releasesState } = status.releases;
  const checked =
    releasesState.checkedAt === null
      ? ""
      : ` Checked ${formatTimeAgo(new Date(releasesState.checkedAt), now)}.`;
  const details = {
    readable: `Releases are read.${checked}`,
    "no-token": "Releases cannot be read: no releases token is set.",
    "not-configured": "This build does not know its repository.",
    unreachable: `${releasesState.detail ?? "GitHub cannot be reached."}${checked}`,
    refused: releasesState.detail ?? "GitHub refused the releases token.",
  } as const;
  const actions: Readonly<
    Partial<Record<typeof releasesState.status, string>>
  > = {
    "no-token":
      "Enter a releases token in Versions (github-setup.md says how to create it).",
    refused:
      "Create a new releases token (github-setup.md) and enter it in Versions.",
  };
  return withAction(
    {
      key: "releases",
      state: status.releases.state,
      title: "Releases",
      detail: details[releasesState.status],
    },
    actions[releasesState.status] ?? null,
  );
}

function expiryDetail(
  expiresOn: string | null,
  daysLeft: number | null,
): string {
  return expiresOn === null || daysLeft === null
    ? "Its expiry is not known."
    : `It ${formatDaysLeft(daysLeft)} (${expiresOn}).`;
}

function releasesTokenRow(status: SystemStatusResponse): StatusRow {
  const token = status.releasesToken;
  return withAction(
    {
      key: "releasesToken",
      state: token.state,
      title: "Releases token",
      detail: token.set
        ? expiryDetail(token.expiresOn, token.daysLeft)
        : "No releases token is set.",
    },
    token.state === "warning" || token.state === "problem"
      ? "Create a new releases token (github-setup.md) and enter it in Versions."
      : null,
  );
}

function registryTokenRow(status: SystemStatusResponse): StatusRow {
  const token = status.registryToken;
  if (token.refused) {
    return {
      key: "registryToken",
      state: token.state,
      title: "Registry token",
      detail: "The registry refused the last download of a version.",
      action:
        'The registry token on the server must be renewed (runbook, "The registry token"), then enter its new expiry in Versions.',
    };
  }
  return withAction(
    {
      key: "registryToken",
      state: token.state,
      title: "Registry token",
      detail:
        token.expiresOn === null
          ? "Its expiry is not known: enter it in Versions to be warned in time."
          : expiryDetail(token.expiresOn, token.daysLeft),
    },
    token.state === "warning" || token.state === "problem"
      ? 'Renew the registry token on the server (runbook, "The registry token"), then enter its new expiry in Versions.'
      : null,
  );
}

function freshStartRow(status: SystemStatusResponse): StatusRow {
  const { state, last } = status.freshStart;
  return withAction(
    {
      key: "freshStart",
      state,
      title: "Last fresh start",
      detail: lastResetStatus(last),
    },
    lastResetAction(last),
  );
}

export function statusRows(
  status: SystemStatusResponse,
  now: Date,
): StatusRow[] {
  const rows = [
    servicesRow(status),
    databaseRow(status),
    backupRow(status, now),
    operationRow(status),
    dataDiskRow(status),
    shareDiskRow(status),
    updaterRow(status),
    releasesRow(status, now),
    releasesTokenRow(status),
    registryTokenRow(status),
    freshStartRow(status),
  ];
  return ORDER.flatMap((state) => rows.filter((row) => row.state === state));
}

export function statusHeadline(rows: readonly StatusRow[]): {
  readonly state: CheckState;
  readonly text: string;
} {
  const problems = rows.filter((row) => row.state === "problem").length;
  const warnings = rows.filter((row) => row.state === "warning").length;
  if (problems > 0) {
    return {
      state: "problem",
      text:
        problems === 1
          ? "1 problem needs attention"
          : `${String(problems)} problems need attention`,
    };
  }
  if (warnings > 0) {
    return {
      state: "warning",
      text:
        warnings === 1
          ? "Everything works, with 1 point to watch"
          : `Everything works, with ${String(warnings)} points to watch`,
    };
  }
  return { state: "ok", text: "Everything is fine" };
}
