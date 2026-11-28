import { describe, expect, it } from "vitest";
import { newestPreResetBackup, planResetUndo } from "./reset-undo-plan.ts";
import type { ShelvedBackup } from "./update-plan.ts";

const NOW = new Date("2026-11-30T10:00:00Z");
const LEVEL = { latest: "m18", applied: 18 };

function backup(
  createdAt: string,
  kind = "pre-reset",
  migration = LEVEL,
): ShelvedBackup {
  return {
    name: `lifeos-${createdAt.slice(0, 19).replaceAll(":", "-")}Z-${kind}`,
    createdAt: new Date(createdAt),
    kind,
    update: null,
    migration,
  };
}

const OLDER = backup("2026-11-26T09:00:00Z");
const NEWEST = backup("2026-11-28T21:10:00Z");
const SHELF = [
  OLDER,
  backup("2026-11-29T03:30:00Z", "daily"),
  NEWEST,
  backup("2026-11-29T15:00:00Z", "pre-update"),
  backup("2026-11-29T16:00:00Z", "manual"),
];

function plan(changes: Partial<Parameters<typeof planResetUndo>[0]> = {}) {
  return planResetUndo({
    busy: false,
    backups: SHELF,
    currentLevel: LEVEL,
    now: NOW,
    ...changes,
  });
}

describe("planResetUndo", () => {
  it("chooses the most recent backup taken before a reset, whatever else is on the shelf", () => {
    expect(newestPreResetBackup(SHELF)).toBe(NEWEST);
    expect(plan()).toEqual({
      backup: {
        name: "lifeos-2026-11-28T21-10-00Z-pre-reset",
        createdAt: "2026-11-28T21:10:00.000Z",
      },
      refusal: null,
    });
  });

  it("refuses when no such backup is kept", () => {
    expect(
      plan({ backups: SHELF.filter((entry) => entry.kind !== "pre-reset") }),
    ).toMatchObject({ backup: null, refusal: { code: "no-backup" } });
  });

  it("refuses during another operation, and still says which backup it is", () => {
    expect(plan({ busy: true })).toMatchObject({
      backup: { name: NEWEST.name },
      refusal: { code: "busy" },
    });
  });

  it("refuses a backup older than seven days, to the second", () => {
    expect(plan({ now: new Date("2026-12-05T21:10:00Z") }).refusal).toBeNull();
    expect(plan({ now: new Date("2026-12-05T21:10:01Z") }).refusal?.code).toBe(
      "too-old",
    );
  });

  it("refuses a backup that comes from a newer migration level than the installed one", () => {
    expect(
      plan({ currentLevel: { latest: "m17", applied: 17 } }).refusal?.code,
    ).toBe("newer-database");
  });

  it("accepts a backup from an older migration level: the migrations run at start", () => {
    expect(
      plan({ currentLevel: { latest: "m19", applied: 19 } }).refusal,
    ).toBeNull();
  });

  it("refuses when the migration level cannot be read", () => {
    expect(plan({ currentLevel: null }).refusal?.code).toBe("newer-database");
  });
});
