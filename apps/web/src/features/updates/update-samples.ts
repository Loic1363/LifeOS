import type {
  Operation,
  OperationStep,
  PlanResponse,
  Release,
  SystemStatusResponse,
} from "@lifeos/contracts";

export const SAMPLE_RELEASE: Release = {
  version: "0.2.1",
  tag: "v0.2.1",
  title: "LifeOS 0.2.1",
  publishedAt: "2026-12-01T09:30:00.000Z",
  notes: [
    "- 0034 — Recurring home tasks, with **coins** for each one done on time ([report](docs/reports/0034-home-upkeep.md))",
    "- 0035 — Files on desktop: the free space at the bottom, as on the phone ([report](docs/reports/0035-files-desktop.md))",
  ].join("\n"),
  prerelease: false,
  sourceUrl: "https://github.com/owner/lifeos/blob/v0.2.1/",
  relation: "newer",
  refusal: null,
};

export const SAMPLE_OLDER_RELEASE: Release = {
  ...SAMPLE_RELEASE,
  version: "0.2.0",
  tag: "v0.2.0",
  title: "LifeOS 0.2.0",
  publishedAt: "2026-11-26T09:30:00.000Z",
  notes:
    "- 0033 — In-app updates, release notes, rollback and system status ([report](docs/reports/0033-in-app-updates.md))",
  sourceUrl: "https://github.com/owner/lifeos/blob/v0.2.0/",
  relation: "older",
};

function step(
  key: OperationStep["key"],
  state: OperationStep["state"],
  minute: number | null,
): OperationStep {
  const at =
    minute === null
      ? null
      : `2026-12-01T20:${String(minute).padStart(2, "0")}:00.000Z`;
  return {
    key,
    state,
    startedAt: at,
    finishedAt: state === "running" || state === "waiting" ? null : at,
  };
}

const BACKUP = {
  name: "lifeos-2026-12-01T20-01-00Z-pre-update",
  createdAt: "2026-12-01T20:01:00.000Z",
};

export const RUNNING_OPERATION: Operation = {
  id: "20261201T200000Z-0a1b",
  trigger: "user",
  direction: "update",
  fromVersion: "0.2.0",
  toVersion: "0.2.1",
  state: "running",
  startedAt: "2026-12-01T20:00:00.000Z",
  finishedAt: null,
  steps: [
    step("download", "done", 0),
    step("back-up", "done", 1),
    step("install-definition", "done", 2),
    step("start", "running", 2),
    step("check-health", "waiting", null),
    step("update-updater", "waiting", null),
  ],
  failure: null,
  reason: null,
  backup: BACKUP,
  restored: null,
  runningVersion: "0.2.0",
  hasLog: false,
};

export const SUCCEEDED_OPERATION: Operation = {
  ...RUNNING_OPERATION,
  state: "succeeded",
  finishedAt: "2026-12-01T20:04:10.000Z",
  steps: RUNNING_OPERATION.steps.map((each) => ({
    ...each,
    state: "done",
    startedAt: each.startedAt ?? "2026-12-01T20:03:00.000Z",
    finishedAt: each.finishedAt ?? "2026-12-01T20:04:00.000Z",
  })),
  runningVersion: "0.2.1",
};

export const ROLLED_BACK_OPERATION: Operation = {
  ...RUNNING_OPERATION,
  id: "20261202T030000Z-0c2d",
  trigger: "automatic",
  state: "rolled-back",
  startedAt: "2026-12-02T03:00:00.000Z",
  finishedAt: "2026-12-02T03:06:40.000Z",
  steps: [
    step("download", "done", 0),
    step("back-up", "done", 1),
    step("install-definition", "done", 2),
    step("start", "failed", 3),
    step("check-health", "skipped", null),
    step("update-updater", "skipped", null),
    step("rollback-definition", "done", 3),
    step("rollback-stop", "done", 3),
    step("rollback-restore", "done", 4),
    step("rollback-start", "done", 5),
    step("rollback-health", "done", 6),
    step("rollback-drop-replaced-database", "done", 6),
  ],
  failure: "unhealthy",
  reason: "The service api keeps stopping (restarting).",
  restored: BACKUP,
  runningVersion: "0.2.0",
  hasLog: true,
};

export const RESTORING_PLAN: PlanResponse = {
  version: "0.2.0",
  installedVersion: "0.2.1",
  direction: "downgrade",
  restore: BACKUP,
  refusal: null,
};

export const STATUS_WITH_PROBLEMS: SystemStatusResponse = {
  checkedAt: "2026-12-02T08:15:00.000Z",
  services: {
    state: "problem",
    items: [
      {
        service: "postgres",
        state: "running",
        health: "healthy",
        exitCode: null,
      },
      { service: "migrate", state: "exited", health: "none", exitCode: 0 },
      { service: "api", state: "running", health: "unhealthy", exitCode: null },
      { service: "proxy", state: "running", health: "healthy", exitCode: null },
      { service: "backup", state: "running", health: "none", exitCode: null },
      {
        service: "updater",
        state: "running",
        health: "healthy",
        exitCode: null,
      },
    ],
  },
  database: { state: "ok", up: true },
  backup: {
    state: "ok",
    last: {
      name: "lifeos-2026-12-02T02-30-00Z-daily",
      kind: "daily",
      createdAt: "2026-12-02T02:30:00.000Z",
      sizeBytes: 196_608,
    },
    stale: false,
  },
  operation: { state: "warning", last: ROLLED_BACK_OPERATION },
  dataDisk: {
    state: "problem",
    freeBytes: 2_684_354_560,
    totalBytes: 512_110_190_592,
    updatesRefused: true,
  },
  shareDisk: {
    state: "ok",
    configured: true,
    freeBytes: 312_000_000_000,
    totalBytes: 1_000_000_000_000,
  },
  updater: { state: "ok", status: "reachable" },
  releases: {
    state: "ok",
    releasesState: {
      status: "readable",
      detail: null,
      checkedAt: "2026-12-02T08:00:00.000Z",
    },
  },
  releasesToken: {
    state: "ok",
    set: true,
    expiresOn: "2027-11-26",
    daysLeft: 359,
  },
  registryToken: {
    state: "warning",
    refused: false,
    expiresOn: "2026-12-20",
    daysLeft: 18,
  },
  freshStart: { state: "ok", last: null },
};
