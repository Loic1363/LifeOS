import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type GarminSyncEntry,
  NO_SYNC_COUNTS,
} from "../../domain/garmin/garmin-sync.js";
import { NO_RUN_ADDITIONS } from "../../application/milestones/milestones-runner.js";
import { SILENT_GARMIN_SYNC_OBSERVER } from "../../application/garmin/sync-garmin.js";
import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { lastValueFrom, of } from "rxjs";
import type { MilestonesRunner } from "../../application/milestones/milestones-runner.js";
import {
  MilestonesAfterChangeInterceptor,
  MilestonesAfterGarminSync,
  changesNothingCounted,
  isChangeRequest,
  isFilesRequest,
  runSummaryText,
} from "./milestones-triggers.js";

const DAY = unsafeCalendarDate(2026, 11, 17);

function syncEntry(outcome: GarminSyncEntry["outcome"]): GarminSyncEntry {
  return {
    id: 7,
    trigger: "scheduled",
    startedAt: new Date("2026-11-17T08:00:00Z"),
    finishedAt: new Date("2026-11-17T08:00:20Z"),
    from: DAY,
    to: DAY,
    outcome,
    errorCode: outcome === "failed" ? "key_rejected" : null,
    requests: 3,
    counts: NO_SYNC_COUNTS,
  };
}

describe("isChangeRequest", () => {
  it("is true for a request that changes data and false for a read", () => {
    expect(
      ["POST", "PUT", "PATCH", "DELETE", "put"].map(isChangeRequest),
    ).toEqual([true, true, true, true, true]);
    expect(["GET", "HEAD", "OPTIONS", "get"].map(isChangeRequest)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("isFilesRequest", () => {
  it.each([
    "/api/files",
    "/api/files/folders",
    "/api/files/content?path=a.txt&name=b.txt",
    "/api/files/trash/20261119t190512-3f9a2c1b7d4e",
    "/api/files-lock/session",
    "/api/files-lock",
    "/api/files?x=1",
  ])("knows %s", (address) => {
    expect(isFilesRequest(address)).toBe(true);
  });

  it.each([
    "/api/days/2026-11-19",
    "/api/filesystem",
    "/api/files-locked",
    "/api/profile/files",
    "/files",
    "",
  ])("leaves %j alone", (address) => {
    expect(isFilesRequest(address)).toBe(false);
  });
});

describe("changesNothingCounted", () => {
  it.each([
    "/api/plans/preview",
    "/api/plans/preview?from=form",
    "/api/plans/preview/",
    "/api/files/folders",
    "/api/files-lock/session",
  ])("knows %s", (address) => {
    expect(changesNothingCounted(address)).toBe(true);
  });

  it.each([
    "/api/plans",
    "/api/plans/7",
    "/api/plans/7/status",
    "/api/plans/7/occurrences/2026-12-01",
    "/api/plans/previews",
    "/api/plans/7/preview",
    "/plans/preview",
    "/api/days/2026-11-19",
    "",
  ])("leaves %j alone", (address) => {
    expect(changesNothingCounted(address)).toBe(false);
  });
});

describe("MilestonesAfterChangeInterceptor", () => {
  async function requestsAfter(
    method: string,
    originalUrl: string,
  ): Promise<number> {
    let requests = 0;
    const runner = { request: () => (requests += 1) };
    const context = {
      switchToHttp: () => ({ getRequest: () => ({ method, originalUrl }) }),
    };
    const next: CallHandler = { handle: () => of("answer") };

    await lastValueFrom(
      new MilestonesAfterChangeInterceptor(
        runner as unknown as MilestonesRunner,
      ).intercept(context as unknown as ExecutionContext, next),
    );
    return requests;
  }

  it("asks for a run after a change and not after a read", async () => {
    expect(await requestsAfter("PUT", "/api/days/2026-11-19")).toBe(1);
    expect(await requestsAfter("GET", "/api/days/2026-11-19")).toBe(0);
  });

  it("asks for nothing after a change of the files or of their lock", async () => {
    expect(await requestsAfter("POST", "/api/files/folders")).toBe(0);
    expect(await requestsAfter("PUT", "/api/files/content?name=a")).toBe(0);
    expect(await requestsAfter("DELETE", "/api/files/trash")).toBe(0);
    expect(await requestsAfter("POST", "/api/files-lock/session")).toBe(0);
  });

  it("asks for nothing after a plan preview request, which is not a change that asks for a run", async () => {
    expect(await requestsAfter("POST", "/api/plans/preview")).toBe(0);
    expect(await requestsAfter("POST", "/api/plans/preview?planId=7")).toBe(0);
  });

  it("still asks for a run after a plan is added, replaced or acted on", async () => {
    expect(await requestsAfter("POST", "/api/plans")).toBe(1);
    expect(await requestsAfter("PUT", "/api/plans/7")).toBe(1);
    expect(
      await requestsAfter("PUT", "/api/plans/7/occurrences/2026-12-01"),
    ).toBe(1);
  });
});

describe("MilestonesAfterGarminSync", () => {
  function observed() {
    const seen: string[] = [];
    const runner = { requests: 0, request: () => (runner.requests += 1) };
    const observer = new MilestonesAfterGarminSync(
      {
        syncFinished: (entry) => seen.push(`finished ${entry.outcome}`),
        syncFailedUnexpectedly: (entryId) =>
          seen.push(`failed ${String(entryId)}`),
      },
      runner,
    );
    return { seen, runner, observer };
  }

  it("asks for a run after a sync that succeeded and still tells the inner observer", () => {
    const { seen, runner, observer } = observed();

    observer.syncFinished(syncEntry("succeeded"));

    expect(runner.requests).toBe(1);
    expect(seen).toEqual(["finished succeeded"]);
  });

  it("asks for nothing after a sync that failed", () => {
    const { seen, runner, observer } = observed();

    observer.syncFinished(syncEntry("failed"));
    observer.syncFailedUnexpectedly(7, new Error("boom"));

    expect(runner.requests).toBe(0);
    expect(seen).toEqual(["finished failed", "failed 7"]);
  });

  it("works around a silent observer", () => {
    const runner = { requests: 0, request: () => (runner.requests += 1) };

    new MilestonesAfterGarminSync(
      SILENT_GARMIN_SYNC_OBSERVER,
      runner,
    ).syncFinished(syncEntry("succeeded"));

    expect(runner.requests).toBe(1);
  });
});

describe("runSummaryText", () => {
  it("says nothing when a run added nothing", () => {
    expect(runSummaryText(NO_RUN_ADDITIONS)).toBeNull();
  });

  it("counts what a run added", () => {
    expect(
      runSummaryText({
        ...NO_RUN_ADDITIONS,
        dailyXp: [{ date: DAY, score: 612, xp: 61 }],
        unlockedTiers: [
          {
            achievementId: "runs-total",
            tier: "bronze",
            unlockedOn: DAY,
            xp: 50,
          },
          {
            achievementId: "runs-total",
            tier: "silver",
            unlockedOn: DAY,
            xp: 100,
          },
        ],
      }),
    ).toBe("Milestones: 1 day(s) frozen, 2 tier(s) unlocked");
  });

  it("counts the missions drawn and the coins earned", () => {
    const entry = {
      date: DAY,
      sourceKind: "mission",
      sourceId: "2026-11-17:push-ups-30",
      label: "30 push-ups",
      fromHistory: false,
    } as const;

    expect(
      runSummaryText({
        ...NO_RUN_ADDITIONS,
        rewards: {
          missions: [
            {
              period: "day",
              periodStart: DAY,
              position: 1,
              missionId: "push-ups-30",
              category: "gym",
              family: "repetitions",
              parameters: {},
              name: "30 push-ups",
              amount: 30,
              coins: 10,
            },
          ],
          coinEntries: [
            { ...entry, amount: 10 },
            {
              ...entry,
              sourceKind: "mission-bonus",
              sourceId: "2026-11-17",
              amount: 25,
            },
          ],
        },
      }),
    ).toBe("Milestones: 1 mission(s) drawn, 35 coin(s) earned");
  });
});
