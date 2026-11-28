import { describe, expect, it } from "vitest";
import { MINIMUM_FREE_BYTES_FOR_UPDATE } from "@lifeos/contracts";
import {
  type PlanInput,
  type ShelvedBackup,
  backupTakenWhenLeaving,
  planUpdate,
  rollbackNeedsRestore,
} from "./update-plan.ts";

const LEVEL_020 = {
  latest: "20261123230000_files_quick_access_exact_path",
  applied: 17,
};
const LEVEL_021 = { latest: "20261201120000_update_check", applied: 18 };

function preUpdate(
  createdAt: string,
  from: string,
  to: string,
  migration = LEVEL_020,
): ShelvedBackup {
  return {
    name: `lifeos-${createdAt.slice(0, 19).replaceAll(":", "-")}Z-pre-update`,
    createdAt: new Date(createdAt),
    kind: "pre-update",
    update: { from, to },
    migration,
  };
}

const BASE: PlanInput = {
  installedVersion: "0.2.1",
  version: "0.2.2",
  busy: false,
  freeBytes: 20 * 1024 * 1024 * 1024,
  backups: [],
  currentLevel: LEVEL_021,
};

describe("planUpdate", () => {
  it("installs a newer version without restoring anything", () => {
    expect(planUpdate(BASE)).toEqual({
      version: "0.2.2",
      installedVersion: "0.2.1",
      direction: "update",
      restore: null,
      refusal: null,
    });
  });

  it("restores the backup taken when LifeOS left the older version, when the database moved since", () => {
    const leaving = preUpdate("2026-12-01T10:00:00Z", "0.2.0", "0.2.1");
    const plan = planUpdate({
      ...BASE,
      version: "0.2.0",
      backups: [
        preUpdate("2026-11-28T10:00:00Z", "0.2.0", "0.2.1"),
        leaving,
        preUpdate("2026-12-02T10:00:00Z", "0.2.1", "0.2.2", LEVEL_021),
      ],
    });
    expect(plan.direction).toBe("downgrade");
    expect(plan.refusal).toBeNull();
    expect(plan.restore).toEqual({
      name: leaving.name,
      createdAt: "2026-12-01T10:00:00.000Z",
    });
  });

  it("goes back without a restore when nothing migrated since", () => {
    const plan = planUpdate({
      ...BASE,
      version: "0.2.0",
      currentLevel: LEVEL_020,
      backups: [preUpdate("2026-12-01T10:00:00Z", "0.2.0", "0.2.1")],
    });
    expect(plan.restore).toBeNull();
    expect(plan.refusal).toBeNull();
  });

  it("refuses to go back when no backup of the older version is kept", () => {
    expect(planUpdate({ ...BASE, version: "0.2.0" }).refusal?.code).toBe(
      "no-backup",
    );
    expect(
      planUpdate({
        ...BASE,
        version: "0.2.0",
        currentLevel: null,
        backups: [preUpdate("2026-12-01T10:00:00Z", "0.2.0", "0.2.1")],
      }).refusal?.code,
    ).toBe("no-backup");
  });

  it.each([
    ["busy", { busy: true }],
    ["already-installed", { version: "0.2.1" }],
    ["no-updater", { version: "0.1.0" }],
    ["low-space", { freeBytes: MINIMUM_FREE_BYTES_FOR_UPDATE - 1 }],
    ["low-space", { freeBytes: null }],
  ] as const)("refuses with %s", (code, change) => {
    const plan = planUpdate({ ...BASE, ...change });
    expect(plan.refusal?.code).toBe(code);
    expect(plan.restore).toBeNull();
  });

  it("names the free space and the space needed", () => {
    expect(
      planUpdate({ ...BASE, freeBytes: 2 * 1024 * 1024 * 1024 }).refusal
        ?.message,
    ).toBe("Only 2.0 GB are free on the LifeOS disk; an update needs 3.0 GB.");
  });
});

describe("the backup of a version left", () => {
  it("is the newest backup taken before leaving it, of kind pre-update", () => {
    const newest = preUpdate("2026-12-03T10:00:00Z", "0.2.0", "0.2.5");
    expect(
      backupTakenWhenLeaving("0.2.0", [
        preUpdate("2026-12-01T10:00:00Z", "0.2.0", "0.2.1"),
        newest,
        {
          ...newest,
          name: "lifeos-2026-12-04T10-00-00Z-manual",
          kind: "manual",
          createdAt: new Date("2026-12-04T10:00:00Z"),
        },
      ]),
    ).toBe(newest);
  });
});

describe("the automatic rollback", () => {
  it("restores when the level moved or cannot be read", () => {
    expect(rollbackNeedsRestore(LEVEL_020, LEVEL_020)).toBe(false);
    expect(rollbackNeedsRestore(LEVEL_020, LEVEL_021)).toBe(true);
    expect(rollbackNeedsRestore(LEVEL_020, null)).toBe(true);
  });

  it("restores after a migration that failed, although the level reads the same", () => {
    expect(rollbackNeedsRestore(LEVEL_020, LEVEL_020, "migration-failed")).toBe(
      true,
    );
    expect(rollbackNeedsRestore(LEVEL_020, LEVEL_020, "unhealthy")).toBe(false);
    expect(rollbackNeedsRestore(LEVEL_020, LEVEL_020, null)).toBe(false);
  });
});
