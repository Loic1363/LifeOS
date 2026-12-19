import { describe, expect, it } from "vitest";
import { statusHeadline, statusRows } from "./system-status-view";
import {
  RESTORING_PLAN,
  ROLLED_BACK_OPERATION,
  RUNNING_OPERATION,
  SAMPLE_OLDER_RELEASE,
  SAMPLE_RELEASE,
  STATUS_WITH_PROBLEMS,
  SUCCEEDED_OPERATION,
} from "./update-samples";
import { latestOf } from "./UpdatesProvider";
import {
  currentStep,
  elapsedText,
  failureAction,
  noticeTitle,
  operationTitle,
  planNote,
  releaseAction,
  releaseRefusalText,
  restoreWarning,
  stepItems,
} from "./updates-view";
import { englishWording } from "../../style";

describe("the progress of an operation", () => {
  it("names each step, the current one and the elapsed time", () => {
    expect(
      stepItems(RUNNING_OPERATION, englishWording).map(
        (step) => `${step.label}: ${step.state}`,
      ),
    ).toEqual([
      "Download version 0.2.1: done",
      "Back up the database: done",
      "Install the stack of 0.2.1: done",
      "Start 0.2.1: running",
      "Check that 0.2.1 is healthy: waiting",
      "Update the updater: waiting",
    ]);
    expect(currentStep(RUNNING_OPERATION, englishWording)).toBe("Start 0.2.1");
    expect(
      elapsedText(
        RUNNING_OPERATION,
        new Date("2026-12-01T20:03:12.000Z"),
        englishWording,
      ),
    ).toBe("3 min 12 s");
    expect(
      elapsedText(
        SUCCEEDED_OPERATION,
        new Date("2027-01-01T00:00:00.000Z"),
        englishWording,
      ),
    ).toBe("4 min 10 s");
  });

  it("titles each result", () => {
    expect(operationTitle(RUNNING_OPERATION, englishWording)).toBe(
      "Installing LifeOS 0.2.1",
    );
    expect(operationTitle(SUCCEEDED_OPERATION, englishWording)).toBe(
      "LifeOS 0.2.1 is installed",
    );
    expect(operationTitle(ROLLED_BACK_OPERATION, englishWording)).toBe(
      "Version 0.2.1 failed and LifeOS went back to 0.2.0",
    );
    expect(
      operationTitle(
        {
          ...RUNNING_OPERATION,
          direction: "downgrade",
          toVersion: "0.2.0",
        },
        englishWording,
      ),
    ).toBe("Going back to LifeOS 0.2.0");
  });

  it("titles what a night did and says what to do after a refused download", () => {
    expect(
      noticeTitle(
        { ...SUCCEEDED_OPERATION, trigger: "automatic" },
        englishWording,
      ),
    ).toBe("LifeOS was updated to 0.2.1 overnight");
    expect(noticeTitle(ROLLED_BACK_OPERATION, englishWording)).toBe(
      "Version 0.2.1 failed and LifeOS went back to 0.2.0",
    );
    expect(
      failureAction(
        {
          ...ROLLED_BACK_OPERATION,
          state: "not-applied",
          failure: "pull-unauthorized",
        },
        englishWording,
      ),
    ).toContain("Renew the registry token");
  });

  it("follows the watched operation from the running one to the finished one", () => {
    expect(latestOf(RUNNING_OPERATION, null)).toBe(RUNNING_OPERATION);
    expect(
      latestOf(RUNNING_OPERATION, {
        operation: null,
        lastOperation: SUCCEEDED_OPERATION,
      }),
    ).toBe(SUCCEEDED_OPERATION);
    expect(
      latestOf(RUNNING_OPERATION, {
        operation: null,
        lastOperation: ROLLED_BACK_OPERATION,
      }),
    ).toBe(RUNNING_OPERATION);
  });
});

describe("the releases", () => {
  it("offer to install or go back, and say why 0.1.0 cannot be reached", () => {
    expect(releaseAction(SAMPLE_RELEASE, englishWording)).toBe("Install 0.2.1");
    expect(releaseAction(SAMPLE_OLDER_RELEASE, englishWording)).toBe(
      "Go back to 0.2.0",
    );
    const old = {
      ...SAMPLE_OLDER_RELEASE,
      version: "0.1.0",
      refusal: "no-updater" as const,
    };
    expect(releaseAction(old, englishWording)).toBeNull();
    expect(releaseRefusalText(old, englishWording)).toContain("command line");
  });

  it("warn before a restore with the date of the backup and what will be lost", () => {
    expect(restoreWarning(RESTORING_PLAN, englishWording)).toBe(
      "Going back to 0.2.0 restores the backup of 1 Dec 2026, 21:01, taken when LifeOS left 0.2.0. Everything entered in LifeOS since 1 Dec 2026, 21:01 will be lost from LifeOS. It is kept in a backup taken just before the restore, so it can still be recovered from the command line.",
    );
    expect(
      restoreWarning({ ...RESTORING_PLAN, restore: null }, englishWording),
    ).toBeNull();
    expect(
      planNote({ ...RESTORING_PLAN, restore: null }, englishWording),
    ).toContain("no backup needs to be restored");
  });
});

describe("System status", () => {
  it("puts problems first, then what to watch, then the rest", () => {
    const rows = statusRows(
      STATUS_WITH_PROBLEMS,
      new Date("2026-12-02T08:16:00.000Z"),
      englishWording,
    );
    expect(rows.map((row) => `${row.state} ${row.key}`)).toEqual([
      "problem services",
      "problem dataDisk",
      "warning operation",
      "warning registryToken",
      "ok database",
      "ok backup",
      "ok shareDisk",
      "ok updater",
      "ok releases",
      "ok releasesToken",
      "ok freshStart",
    ]);
    expect(rows[0]?.detail).toBe("api: running, unhealthy.");
    expect(statusHeadline(rows, englishWording)).toEqual({
      state: "problem",
      text: "2 problems need attention",
    });
  });

  it("says when everything is fine", () => {
    const fine = {
      ...STATUS_WITH_PROBLEMS,
      services: {
        ...STATUS_WITH_PROBLEMS.services,
        state: "ok" as const,
        items: [],
      },
      dataDisk: {
        ...STATUS_WITH_PROBLEMS.dataDisk,
        state: "ok" as const,
        updatesRefused: false,
      },
      operation: { state: "ok" as const, last: null },
      registryToken: {
        ...STATUS_WITH_PROBLEMS.registryToken,
        state: "ok" as const,
      },
    };
    expect(
      statusHeadline(
        statusRows(fine, new Date(), englishWording),
        englishWording,
      ),
    ).toEqual({
      state: "ok",
      text: "Everything is fine",
    });
  });

  it("asks to renew a registry token refused at the last download", () => {
    const rows = statusRows(
      {
        ...STATUS_WITH_PROBLEMS,
        registryToken: {
          state: "problem",
          refused: true,
          expiresOn: null,
          daysLeft: null,
        },
      },
      new Date(),
      englishWording,
    );
    expect(rows.find((row) => row.key === "registryToken")?.action).toContain(
      "The registry token on the server must be renewed",
    );
  });
});
