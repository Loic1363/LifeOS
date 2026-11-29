import { describe, expect, it } from "vitest";
import { backupNameOf, readBackupName } from "../backups/backup-name.js";
import { RETENTION, backupsToKeep } from "../backups/backup-retention.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { alcoholFreeStretchSince } from "../day/alcohol-free-stretch.js";
import {
  emptyDayLog,
  hasRealWeight,
  holdsAnything,
  isLogged,
} from "../day/day-log.js";
import {
  type FreshStartRecord,
  milestonesStartAfter,
} from "./fresh-start-record.js";
import {
  categoryStarts,
  isResetCategory,
  resetCategoriesOf,
} from "./reset-categories.js";
import { scoreBuildUp } from "./score-build-up.js";
import {
  UNDO_BACKUP_MISSING_REASON,
  UNDO_BACKUP_REPLACED_REASON,
  UNDO_EXPIRED_REASON,
  undoDeadline,
  undoStanding,
  withinUndoWindow,
} from "./undo-window.js";

const START = unsafeCalendarDate(2026, 11, 27);
const PERFORMED_AT = new Date("2026-11-27T21:10:04.000Z");
const BACKUP_NAME = "lifeos-2026-11-27T21-10-00Z-pre-reset";

const RESET: FreshStartRecord = {
  performedAt: PERFORMED_AT,
  startDate: START,
  categories: ["drinks", "milestones"],
  backup: { name: BACKUP_NAME, createdAt: new Date("2026-11-27T21:10:00Z") },
  todayWeightKg: 99.4,
  estimatedDays: 12,
};

describe("the undo window", () => {
  it("lasts seven days from the moment of the reset", () => {
    expect(undoDeadline(PERFORMED_AT).toISOString()).toBe(
      "2026-12-04T21:10:04.000Z",
    );
    expect(
      withinUndoWindow(PERFORMED_AT, new Date("2026-12-04T21:10:04.000Z")),
    ).toBe(true);
    expect(
      withinUndoWindow(PERFORMED_AT, new Date("2026-12-04T21:10:05.000Z")),
    ).toBe(false);
  });

  it("offers the undo while the updater would restore the backup of this reset", () => {
    expect(
      undoStanding(
        RESET,
        new Date("2026-11-30T08:00:00Z"),
        { name: BACKUP_NAME, refusal: null },
        null,
      ),
    ).toEqual({
      state: "available",
      until: new Date("2026-12-04T21:10:04.000Z"),
      reason: null,
    });
  });

  it("refuses after seven days, whatever the updater says", () => {
    expect(
      undoStanding(
        RESET,
        new Date("2026-12-05T08:00:00Z"),
        { name: BACKUP_NAME, refusal: null },
        null,
      ),
    ).toMatchObject({ state: "expired", reason: UNDO_EXPIRED_REASON });
  });

  it("refuses when the updater would restore another backup, or none", () => {
    const now = new Date("2026-11-30T08:00:00Z");

    expect(
      undoStanding(
        RESET,
        now,
        { name: "lifeos-2026-11-29T10-00-00Z-pre-reset", refusal: null },
        null,
      ),
    ).toMatchObject({
      state: "unavailable",
      reason: UNDO_BACKUP_REPLACED_REASON,
    });
    expect(
      undoStanding(RESET, now, { name: null, refusal: null }, null),
    ).toMatchObject({
      state: "unavailable",
      reason: UNDO_BACKUP_MISSING_REASON,
    });
  });

  it("passes on why the updater refuses or cannot be asked", () => {
    const now = new Date("2026-11-30T08:00:00Z");

    expect(
      undoStanding(
        RESET,
        now,
        { name: BACKUP_NAME, refusal: "An update is in progress." },
        null,
      ),
    ).toMatchObject({
      state: "unavailable",
      reason: "An update is in progress.",
    });
    expect(
      undoStanding(RESET, now, null, "The updater does not answer."),
    ).toMatchObject({
      state: "unavailable",
      reason: "The updater does not answer.",
    });
  });
});

describe("scoreBuildUp", () => {
  it("counts the days since the start, the start day being day 1", () => {
    expect(scoreBuildUp(START, START)).toEqual({ day: 1, days: 30 });
    expect(scoreBuildUp(START, addDays(START, 29))).toEqual({
      day: 30,
      days: 30,
    });
  });

  it("ends after thirty days and does not exist without a reset", () => {
    expect(scoreBuildUp(START, addDays(START, 30))).toBeNull();
    expect(scoreBuildUp(null, START)).toBeNull();
    expect(scoreBuildUp(START, addDays(START, -1))).toBeNull();
  });
});

describe("the reset categories", () => {
  it("knows the six categories and no other", () => {
    expect(isResetCategory("gym")).toBe(true);
    expect(isResetCategory("weight")).toBe(false);
    expect(resetCategoriesOf(["milestones", "garmin", "drinks"])).toEqual([
      "drinks",
      "milestones",
    ]);
  });

  it("gives each category the date of the last reset that included it", () => {
    expect(
      categoryStarts([
        { startDate: START, categories: ["drinks", "gym"] },
        { startDate: addDays(START, 5), categories: ["drinks"] },
      ]),
    ).toEqual({
      drinks: addDays(START, 5),
      outings: null,
      gym: START,
      daily: null,
      milestones: null,
      plans: null,
    });
  });
});

describe("milestonesStartAfter", () => {
  it("counts restarted milestones from the day after the fresh start, so that nothing of that day is granted", () => {
    expect(milestonesStartAfter(START, ["drinks", "milestones"])).toEqual(
      addDays(START, 1),
    );
  });

  it("keeps counting from the start date when the milestones were not restarted", () => {
    expect(milestonesStartAfter(START, ["drinks", "gym"])).toEqual(START);
    expect(milestonesStartAfter(START, [])).toEqual(START);
  });
});

describe("alcoholFreeStretchSince", () => {
  const NOW = new Date("2026-11-30T12:00:00Z");

  it("counts from the last drink when LifeOS never reset", () => {
    expect(
      alcoholFreeStretchSince([new Date("2026-11-25T20:00:00Z")], NOW, null),
    ).toMatchObject({
      state: "counting",
      countedFrom: "last_drink",
      currentStretchStart: new Date("2026-11-25T20:00:00Z"),
    });
    expect(alcoholFreeStretchSince([], NOW, null)).toEqual({
      state: "no_data",
    });
  });

  it("counts from the fresh start when no drink was recorded since", () => {
    expect(
      alcoholFreeStretchSince(
        [new Date("2026-11-25T20:00:00Z")],
        NOW,
        PERFORMED_AT,
      ),
    ).toEqual({
      state: "counting",
      countedFrom: "fresh_start",
      currentStretchStart: PERFORMED_AT,
      longestStretch: { start: PERFORMED_AT, end: null },
    });
  });

  it("lets the first drink after the fresh start take over", () => {
    const drink = new Date("2026-11-29T19:00:00Z");

    expect(alcoholFreeStretchSince([drink], NOW, PERFORMED_AT)).toEqual({
      state: "counting",
      countedFrom: "last_drink",
      currentStretchStart: drink,
      longestStretch: { start: PERFORMED_AT, end: drink },
    });
  });
});

describe("a day with an estimated weight", () => {
  const day = {
    ...emptyDayLog(addDays(START, -3)),
    weightKg: 100.2,
    weightEstimated: true,
  };

  it("is stored but is not a logged day", () => {
    expect(holdsAnything(day)).toBe(true);
    expect(hasRealWeight(day)).toBe(false);
    expect(isLogged(day)).toBe(false);
  });

  it("is a logged day once its weight is real or something else is entered", () => {
    expect(isLogged({ ...day, weightEstimated: false })).toBe(true);
    expect(isLogged({ ...day, mood: 4 })).toBe(true);
    expect(holdsAnything(emptyDayLog(START))).toBe(false);
  });
});

describe("backups taken before a reset", () => {
  it("have their own kind in the name", () => {
    const name = backupNameOf("pre-reset", new Date("2026-11-27T21:10:00Z"));

    expect(name).toBe(BACKUP_NAME);
    expect(readBackupName(name)?.kind).toBe("pre-reset");
  });

  it("are kept apart, the five most recent", () => {
    const backups = Array.from({ length: 8 }, (_, index) => {
      const createdAt = new Date(Date.UTC(2026, 10, 20 + index, 9));
      return {
        name: backupNameOf("pre-reset", createdAt),
        kind: "pre-reset" as const,
        createdAt,
      };
    });
    const others = Array.from({ length: 12 }, (_, index) => {
      const createdAt = new Date(Date.UTC(2026, 10, 1 + index, 9));
      return {
        name: backupNameOf("pre-update", createdAt),
        kind: "pre-update" as const,
        createdAt,
      };
    });

    const kept = backupsToKeep([...backups, ...others], "Europe/Brussels");

    expect(RETENTION.preReset).toBe(5);
    expect(backups.filter((backup) => kept.has(backup.name))).toEqual(
      backups.slice(3),
    );
    expect(others.filter((backup) => kept.has(backup.name))).toHaveLength(10);
  });
});
