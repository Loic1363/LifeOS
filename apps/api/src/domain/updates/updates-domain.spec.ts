import { describe, expect, it } from "vitest";
import { backupNameOf } from "../backups/backup-name.js";
import {
  type PublishedRelease,
  listedReleases,
  newestFullReleaseAbove,
  versionOfTag,
} from "./releases.js";
import {
  dataDiskCheck,
  noticeOf,
  operationCheck,
  servicesCheck,
  serviceState,
  shareDiskCheck,
  tokenCheck,
} from "./system-checks.js";
import {
  automaticCandidate,
  dailyBackupTakenToday,
  daysUntil,
  nextAutomaticRun,
  nextLocalDayStart,
  offeredVersion,
} from "./update-schedule.js";

const ZONE = "Europe/Brussels";
const NOW = new Date("2026-11-25T12:00:00Z");

function release(
  version: string,
  prerelease = version.includes("-"),
): PublishedRelease {
  return {
    version,
    tag: `v${version}`,
    title: `LifeOS ${version}`,
    publishedAt: NOW,
    notes: "",
    prerelease,
    sourceUrl: `https://github.com/owner/lifeos/blob/v${version}/`,
  };
}

const RELEASES = [
  release("0.1.0"),
  release("0.2.0"),
  release("0.2.2"),
  release("0.2.1"),
  release("0.3.0-rc.1"),
];

describe("the releases", () => {
  it("read a version from a tag", () => {
    expect(versionOfTag("v0.2.1")).toBe("0.2.1");
    expect(versionOfTag("0.2.1-rc.1")).toBe("0.2.1-rc.1");
    expect(versionOfTag("latest")).toBeNull();
  });

  it("are listed newest first with what can be installed", () => {
    expect(
      listedReleases(RELEASES, "0.2.1").map((item) => [
        item.version,
        item.relation,
        item.refusal,
      ]),
    ).toEqual([
      ["0.3.0-rc.1", "newer", null],
      ["0.2.2", "newer", null],
      ["0.2.1", "installed", "installed"],
      ["0.2.0", "older", null],
      ["0.1.0", "older", "no-updater"],
    ]);
  });

  it("offer the newest full release above the installed one only", () => {
    expect(newestFullReleaseAbove(RELEASES, "0.2.0", new Set())?.version).toBe(
      "0.2.2",
    );
    expect(
      newestFullReleaseAbove(RELEASES, "0.2.0", new Set(["0.2.2"]))?.version,
    ).toBe("0.2.1");
    expect(newestFullReleaseAbove(RELEASES, "0.2.2", new Set())).toBeNull();
    expect(
      newestFullReleaseAbove([release("0.3.0", true)], "0.2.2", new Set()),
    ).toBeNull();
  });
});

describe("the offer", () => {
  const context = {
    releases: RELEASES,
    installed: "0.2.0",
    skippedVersion: null,
    remindAfter: null,
    now: NOW,
    operationRunning: false,
  };

  it("names the newest full release", () => {
    expect(offeredVersion(context)).toBe("0.2.2");
  });

  it("waits after Later, skips a skipped version and stays away during an operation", () => {
    expect(
      offeredVersion({
        ...context,
        remindAfter: new Date("2026-11-25T23:00:00Z"),
      }),
    ).toBeNull();
    expect(
      offeredVersion({
        ...context,
        remindAfter: new Date("2026-11-25T11:00:00Z"),
      }),
    ).toBe("0.2.2");
    expect(offeredVersion({ ...context, skippedVersion: "0.2.2" })).toBe(
      "0.2.1",
    );
    expect(offeredVersion({ ...context, operationRunning: true })).toBeNull();
  });

  it("asks again from the start of the next day", () => {
    expect(nextLocalDayStart(NOW, ZONE).toISOString()).toBe(
      "2026-11-25T23:00:00.000Z",
    );
  });
});

describe("the automatic updates", () => {
  it("run half an hour after the daily backup", () => {
    expect(nextAutomaticRun(NOW, 3 * 60 + 30, ZONE).toISOString()).toBe(
      "2026-11-26T03:00:00.000Z",
    );
    expect(nextAutomaticRun(NOW, 23 * 60 + 45, ZONE).toISOString()).toBe(
      "2026-11-25T23:15:00.000Z",
    );
  });

  it("never try again a version that failed, nor a skipped one", () => {
    const base = {
      releases: RELEASES,
      installed: "0.2.0",
      skippedVersion: null,
      operations: [],
    };
    expect(automaticCandidate(base)).toBe("0.2.2");
    expect(
      automaticCandidate({
        ...base,
        operations: [{ toVersion: "0.2.2", state: "rolled-back" }],
      }),
    ).toBe("0.2.1");
    expect(
      automaticCandidate({
        ...base,
        skippedVersion: "0.2.2",
        operations: [{ toVersion: "0.2.1", state: "not-applied" }],
      }),
    ).toBeNull();
  });

  it("wait for a daily backup of the same day", () => {
    const daily = (instant: string) => {
      const createdAt = new Date(instant);
      return {
        name: backupNameOf("daily", createdAt),
        kind: "daily" as const,
        createdAt,
      };
    };
    expect(
      dailyBackupTakenToday([daily("2026-11-25T02:30:00Z")], NOW, ZONE),
    ).toBe(true);
    expect(
      dailyBackupTakenToday([daily("2026-11-24T22:30:00Z")], NOW, ZONE),
    ).toBe(false);
    expect(
      dailyBackupTakenToday([daily("2026-11-24T23:30:00Z")], NOW, ZONE),
    ).toBe(true);
  });
});

describe("the checks of System status", () => {
  it("judge each service", () => {
    expect(
      serviceState({
        service: "migrate",
        state: "exited",
        health: "none",
        exitCode: 0,
      }),
    ).toBe("ok");
    expect(
      serviceState({
        service: "migrate",
        state: "exited",
        health: "none",
        exitCode: 1,
      }),
    ).toBe("problem");
    expect(
      serviceState({
        service: "api",
        state: "running",
        health: "unhealthy",
        exitCode: null,
      }),
    ).toBe("problem");
    expect(
      serviceState({
        service: "api",
        state: "running",
        health: "starting",
        exitCode: null,
      }),
    ).toBe("warning");
    expect(
      serviceState({
        service: "api",
        state: "restarting",
        health: "none",
        exitCode: null,
      }),
    ).toBe("problem");
    expect(servicesCheck([], "unreachable")).toBe("unknown");
  });

  it("judge the disks and the tokens", () => {
    expect(dataDiskCheck(2 * 1024 ** 3)).toBe("problem");
    expect(dataDiskCheck(5 * 1024 ** 3)).toBe("warning");
    expect(dataDiskCheck(50 * 1024 ** 3)).toBe("ok");
    expect(dataDiskCheck(null)).toBe("unknown");
    expect(shareDiskCheck(true, 500 * 1024 ** 2)).toBe("problem");
    expect(shareDiskCheck(false, null)).toBe("unknown");
    expect(tokenCheck(31)).toBe("ok");
    expect(tokenCheck(30)).toBe("warning");
    expect(tokenCheck(-1)).toBe("problem");
    expect(daysUntil("2026-12-25", NOW, ZONE)).toBe(30);
    expect(daysUntil("someday", NOW, ZONE)).toBeNull();
  });

  it("judge the last operation and choose what is shown once", () => {
    const last = {
      id: "a",
      trigger: "user",
      state: "succeeded",
      failure: null,
      finishedAt: "2026-11-25T03:10:00Z",
    };
    expect(operationCheck(last)).toBe("ok");
    expect(operationCheck({ ...last, state: "failed" })).toBe("problem");
    expect(operationCheck({ ...last, failure: "handover-failed" })).toBe(
      "warning",
    );
    expect(noticeOf(last, null)).toBeNull();
    expect(noticeOf({ ...last, trigger: "automatic" }, null)?.id).toBe("a");
    expect(noticeOf({ ...last, trigger: "automatic" }, "a")).toBeNull();
    expect(noticeOf({ ...last, state: "rolled-back" }, null)?.id).toBe("a");
    expect(
      noticeOf({ ...last, trigger: "automatic", finishedAt: null }, null),
    ).toBeNull();
  });
});
