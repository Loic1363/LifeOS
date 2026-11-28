import { describe, expect, it } from "vitest";
import { lastBackupSchema } from "../about/about.js";
import { operationSchema } from "./operations.js";
import { systemStatusResponseSchema } from "./system-status.js";
import { installRequestSchema, updatePlanSchema } from "./updater-protocol.js";
import {
  installInputSchema,
  releaseSchema,
  releasesTokenInputSchema,
  updatesResponseSchema,
} from "./updates.js";

const OPERATION = {
  id: "20261125T143000Z-0a1b",
  trigger: "user",
  direction: "update",
  fromVersion: "0.2.0",
  toVersion: "0.2.1",
  state: "rolled-back",
  startedAt: "2026-11-25T14:30:00.000Z",
  finishedAt: "2026-11-25T14:41:00.000Z",
  steps: [
    {
      key: "download",
      state: "done",
      startedAt: "2026-11-25T14:30:00.000Z",
      finishedAt: "2026-11-25T14:31:00.000Z",
    },
    {
      key: "rollback-start",
      state: "waiting",
      startedAt: null,
      finishedAt: null,
    },
  ],
  failure: "unhealthy",
  reason: "The API did not become healthy.",
  backup: {
    name: "lifeos-2026-11-25T14-31-00Z-pre-update",
    createdAt: "2026-11-25T14:31:00.000Z",
  },
  restored: null,
  runningVersion: "0.2.0",
  hasLog: true,
};

const RELEASE = {
  version: "0.2.1",
  tag: "v0.2.1",
  title: "LifeOS 0.2.1",
  publishedAt: "2026-11-25T10:00:00Z",
  notes: "- 0034 — Something ([report](docs/reports/0034-something.md))",
  prerelease: false,
  sourceUrl: "https://github.com/owner/lifeos/blob/v0.2.1/",
  relation: "newer",
  refusal: null,
};

describe("operationSchema", () => {
  it("accepts a recorded operation", () => {
    expect(operationSchema.parse(OPERATION)).toEqual(OPERATION);
  });

  it.each([
    ["an identifier that is not one", { id: "../../etc" }],
    ["an unknown step", { steps: [{ ...OPERATION.steps[0], key: "prune" }] }],
    [
      "a backup name that is not one",
      { backup: { ...OPERATION.backup, name: "x" } },
    ],
    ["a version that is not one", { toVersion: "latest" }],
  ])("refuses %s", (_, change) => {
    expect(operationSchema.safeParse({ ...OPERATION, ...change }).success).toBe(
      false,
    );
  });
});

describe("the updater protocol", () => {
  it("accepts an install request and refuses a field outside the list", () => {
    const request = {
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    };
    expect(installRequestSchema.parse(request)).toEqual(request);
    expect(
      installRequestSchema.safeParse({ ...request, project: "other" }).success,
    ).toBe(false);
    expect(
      installRequestSchema.safeParse({ ...request, trigger: "command-line" })
        .success,
    ).toBe(false);
  });

  it("accepts a plan that restores a backup", () => {
    const plan = {
      version: "0.2.0",
      installedVersion: "0.2.1",
      direction: "downgrade",
      restore: OPERATION.backup,
      refusal: null,
    };
    expect(updatePlanSchema.parse(plan)).toEqual(plan);
  });
});

describe("updates contracts", () => {
  it("accepts a release and refuses a source that is not https", () => {
    expect(releaseSchema.parse(RELEASE)).toEqual(RELEASE);
    expect(
      releaseSchema.safeParse({ ...RELEASE, sourceUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
  });

  it("carries no token, only whether it is set", () => {
    const response = updatesResponseSchema.parse({
      installedVersion: "0.2.0",
      updaterStatus: "reachable",
      releases: [RELEASE],
      releasesState: { status: "readable", detail: null, checkedAt: null },
      automatic: false,
      offer: "0.2.1",
      releasesToken: { set: true, expiresOn: "2027-11-25" },
      registryTokenExpiresOn: null,
      operation: null,
      lastOperation: OPERATION,
      notice: null,
    });
    expect(Object.keys(response.releasesToken)).toEqual(["set", "expiresOn"]);
  });

  it("asks for the password on an install", () => {
    expect(
      installInputSchema.safeParse({ version: "0.2.1", acceptedRestore: null })
        .success,
    ).toBe(false);
  });

  it("accepts only a fine-grained token", () => {
    const valid = `github_pat_${"A1_".repeat(10)}`;
    expect(
      releasesTokenInputSchema.safeParse({ token: valid, password: "p" })
        .success,
    ).toBe(true);
    expect(
      releasesTokenInputSchema.safeParse({ token: "ghp_abc", password: "p" })
        .success,
    ).toBe(false);
  });
});

describe("systemStatusResponseSchema", () => {
  it("accepts a status with a problem", () => {
    const status = {
      checkedAt: "2026-11-25T14:00:00.000Z",
      services: {
        state: "problem",
        items: [
          {
            service: "api",
            state: "running",
            health: "unhealthy",
            exitCode: null,
          },
        ],
      },
      database: { state: "ok", up: true },
      backup: {
        state: "ok",
        last: lastBackupSchema.parse({
          name: "lifeos-2026-11-25T02-30-00Z-daily",
          kind: "daily",
          createdAt: "2026-11-25T02:30:00.000Z",
          sizeBytes: 100,
        }),
        stale: false,
      },
      operation: { state: "warning", last: OPERATION },
      dataDisk: {
        state: "problem",
        freeBytes: 1,
        totalBytes: 2,
        updatesRefused: true,
      },
      shareDisk: {
        state: "unknown",
        configured: false,
        freeBytes: null,
        totalBytes: null,
      },
      updater: { state: "ok", status: "reachable" },
      releases: {
        state: "warning",
        releasesState: { status: "no-token", detail: null, checkedAt: null },
      },
      releasesToken: {
        state: "warning",
        set: false,
        expiresOn: null,
        daysLeft: null,
      },
      registryToken: {
        state: "warning",
        refused: false,
        expiresOn: "2026-12-01",
        daysLeft: 6,
      },
      freshStart: { state: "ok", last: null },
    };
    expect(systemStatusResponseSchema.parse(status)).toEqual(status);
  });
});
