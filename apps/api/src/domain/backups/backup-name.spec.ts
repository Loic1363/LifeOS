import { describe, expect, it } from "vitest";
import { backupNameOf, newestFirst, readBackupName } from "./backup-name.js";

const AT = new Date("2026-11-24T02:30:05.900Z");

describe("backup names", () => {
  it("name a backup by its UTC instant to the second and its kind", () => {
    expect(backupNameOf("daily", AT)).toBe("lifeos-2026-11-24T02-30-05Z-daily");
    expect(backupNameOf("pre-migration", AT)).toBe(
      "lifeos-2026-11-24T02-30-05Z-pre-migration",
    );
    expect(backupNameOf("pre-update", AT)).toBe(
      "lifeos-2026-11-24T02-30-05Z-pre-update",
    );
  });

  it("read back what they name", () => {
    expect(readBackupName("lifeos-2026-11-24T02-30-05Z-manual")).toEqual({
      name: "lifeos-2026-11-24T02-30-05Z-manual",
      kind: "manual",
      createdAt: new Date("2026-11-24T02:30:05.000Z"),
    });
  });

  it.each([
    "lifeos-2026-11-24T02-30-05Z-daily.partial",
    "lifeos-2026-11-24T02-30-05Z-weekly",
    "lifeos-2026-02-30T02-30-05Z-daily",
    "lifeos-2026-11-24T24-30-05Z-daily",
    "lifeos-export-2026-11-24T02-30-05Z.sql.gz",
    "import",
    "",
  ])("refuse %j", (name) => {
    expect(readBackupName(name)).toBeNull();
  });

  it("order the newest first", () => {
    const names = [
      "lifeos-2026-11-22T02-30-00Z-daily",
      "lifeos-2026-11-24T02-30-00Z-daily",
      "lifeos-2026-11-23T02-30-00Z-daily",
    ];
    expect(
      newestFirst(
        names
          .map((name) => readBackupName(name))
          .filter((backup) => backup !== null),
      ).map((backup) => backup.name),
    ).toEqual([names[1], names[2], names[0]]);
  });
});
