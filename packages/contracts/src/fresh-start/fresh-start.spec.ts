import { describe, expect, it } from "vitest";
import { BACKUP_NAME_PATTERN } from "../about/about.js";
import { alcoholFreeStretchResponseSchema } from "../drinks/alcohol-free-stretch.js";
import { operationSchema } from "../updates/operations.js";
import {
  noParametersSchema,
  preResetBackupSchema,
  resetUndoPlanSchema,
} from "../updates/updater-protocol.js";
import {
  RESET_CATEGORIES,
  freshStartResponseSchema,
  resetInputSchema,
  undoResetInputSchema,
} from "./fresh-start.js";

const BACKUP = {
  name: "lifeos-2026-11-27T22-10-00Z-pre-reset",
  createdAt: "2026-11-27T22:10:00.000Z",
};

const RESET = {
  performedAt: "2026-11-27T22:10:04.000Z",
  startDate: "2026-11-27",
  categories: [...RESET_CATEGORIES],
  backup: BACKUP,
  todayWeightKg: 99.4,
  estimatedDays: 12,
  undo: {
    state: "available",
    until: "2026-12-04T22:10:04.000Z",
    reason: null,
  },
};

const NO_STARTS = {
  drinks: null,
  outings: null,
  gym: null,
  daily: null,
  milestones: null,
  plans: null,
};

describe("resetInputSchema", () => {
  const input = {
    categories: ["drinks", "milestones"],
    todayWeightKg: 99.4,
    confirmation: "RESET",
    password: "correct horse battery",
  };

  it("accepts chosen categories, a weight, the typed word and the password", () => {
    expect(resetInputSchema.parse(input)).toEqual(input);
    expect(
      resetInputSchema.safeParse({ ...input, categories: [] }).success,
    ).toBe(true);
  });

  it("refuses another word than RESET, in any case", () => {
    for (const confirmation of ["reset", "Reset", "", "RESET "]) {
      expect(
        resetInputSchema.safeParse({ ...input, confirmation }).success,
      ).toBe(false);
    }
  });

  it("refuses an unknown category, a category named twice and a weight out of range", () => {
    expect(
      resetInputSchema.safeParse({ ...input, categories: ["weight"] }).success,
    ).toBe(false);
    expect(
      resetInputSchema.safeParse({ ...input, categories: ["gym", "gym"] })
        .success,
    ).toBe(false);
    expect(
      resetInputSchema.safeParse({ ...input, todayWeightKg: 10 }).success,
    ).toBe(false);
  });

  it("refuses a request without password or with a backup name", () => {
    expect(resetInputSchema.safeParse({ ...input, password: "" }).success).toBe(
      false,
    );
    expect(
      resetInputSchema.safeParse({ ...input, backup: BACKUP.name }).success,
    ).toBe(false);
  });
});

describe("undoResetInputSchema", () => {
  it("carries the password and nothing else", () => {
    expect(undoResetInputSchema.parse({ password: "secret" })).toEqual({
      password: "secret",
    });
    expect(
      undoResetInputSchema.safeParse({
        password: "secret",
        backup: BACKUP.name,
      }).success,
    ).toBe(false);
    expect(
      undoResetInputSchema.safeParse({ password: "secret", database: "lifeos" })
        .success,
    ).toBe(false);
  });
});

describe("freshStartResponseSchema", () => {
  it("accepts an installation that never reset", () => {
    const response = {
      today: "2026-11-27",
      available: false,
      unavailableReason: "This LifeOS runs without its updater.",
      trackingStartDate: null,
      categoryStarts: NO_STARTS,
      lastWeight: null,
      todayWeightKg: null,
      missingWeightDays: 0,
      lastReset: null,
      scoreBuildUp: null,
    };

    expect(freshStartResponseSchema.parse(response)).toEqual(response);
  });

  it("accepts the state after a reset", () => {
    const response = {
      today: "2026-11-29",
      available: true,
      unavailableReason: null,
      trackingStartDate: "2026-11-27",
      categoryStarts: { ...NO_STARTS, drinks: "2026-11-27", gym: "2026-11-27" },
      lastWeight: { date: "2026-11-27", weightKg: 99.4 },
      todayWeightKg: null,
      missingWeightDays: 1,
      lastReset: RESET,
      scoreBuildUp: { day: 3, days: 30 },
    };

    expect(freshStartResponseSchema.parse(response)).toEqual(response);
  });
});

describe("the updater protocol of a fresh start", () => {
  it("knows backups taken before a reset", () => {
    expect(BACKUP_NAME_PATTERN.test(BACKUP.name)).toBe(true);
    expect(preResetBackupSchema.parse({ backup: BACKUP })).toEqual({
      backup: BACKUP,
    });
  });

  it("takes no parameter: any key is refused", () => {
    expect(noParametersSchema.parse({})).toEqual({});
    for (const body of [
      { backup: BACKUP.name },
      { database: "lifeos" },
      { name: "lifeos-2026-11-27T22-10-00Z-daily" },
    ]) {
      expect(noParametersSchema.safeParse(body).success).toBe(false);
    }
  });

  it("answers the backup the updater chose, or why it refuses", () => {
    expect(
      resetUndoPlanSchema.safeParse({ backup: BACKUP, refusal: null }).success,
    ).toBe(true);
    expect(
      resetUndoPlanSchema.safeParse({
        backup: null,
        refusal: { code: "no-backup", message: "No backup." },
      }).success,
    ).toBe(true);
    expect(
      resetUndoPlanSchema.safeParse({
        backup: null,
        refusal: { code: "other", message: "No." },
      }).success,
    ).toBe(false);
  });

  it("accepts an operation that restores without changing the version", () => {
    const operation = {
      id: "20261128T101500Z-ab12",
      trigger: "user",
      direction: "restore",
      fromVersion: "0.2.1",
      toVersion: "0.2.1",
      state: "running",
      startedAt: "2026-11-28T10:15:00.000Z",
      finishedAt: null,
      steps: [],
      failure: null,
      reason: null,
      backup: null,
      restored: null,
      runningVersion: "0.2.1",
      hasLog: false,
    };

    expect(operationSchema.parse(operation)).toEqual(operation);
  });
});

describe("alcoholFreeStretchResponseSchema", () => {
  it("counts from a fresh start without a last drink", () => {
    const response = {
      state: "counting",
      currentStretchStart: "2026-11-27T22:10:04.000Z",
      countedFrom: "fresh_start",
      lastDrinkDay: null,
      longestStretch: { start: "2026-11-27T22:10:04.000Z", end: null },
    };

    expect(alcoholFreeStretchResponseSchema.parse(response)).toEqual(response);
  });
});
