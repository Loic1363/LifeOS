import {
  BACKUP_KINDS as CONTRACT_BACKUP_KINDS,
  BACKUP_STALE_AFTER_HOURS,
  COMMIT_PATTERN,
  aboutResponseSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { BACKUP_KINDS, backupNameOf } from "../domain/backups/backup-name.js";
import { STALE_AFTER_HOURS } from "../domain/backups/backup-freshness.js";
import { TEST_BUILD } from "../../test/fake-about.js";
import { toAboutResponse } from "./about/about-response.js";

describe("about contracts and the API", () => {
  it("know the same kinds of backup and the same warning delay", () => {
    expect([...BACKUP_KINDS]).toEqual([...CONTRACT_BACKUP_KINDS]);
    expect(STALE_AFTER_HOURS).toBe(BACKUP_STALE_AFTER_HOURS);
  });

  it("agree on the answer, with and without a backup", () => {
    const createdAt = new Date("2026-11-24T02:30:00Z");
    for (const lastBackup of [
      null,
      {
        name: backupNameOf("pre-migration", createdAt),
        kind: "pre-migration" as const,
        createdAt,
        sizeBytes: 10,
      },
    ]) {
      expect(
        aboutResponseSchema.safeParse(
          toAboutResponse({
            build: TEST_BUILD,
            migration: {
              latest: "20261120190000_files_quick_access",
              applied: 17,
            },
            timeZone: "Europe/Brussels",
            lastBackup,
            backupStale: lastBackup === null,
          }),
        ).success,
      ).toBe(true);
    }
    expect(COMMIT_PATTERN.test(TEST_BUILD.commit ?? "")).toBe(true);
  });
});
