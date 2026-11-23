import { describe, expect, it } from "vitest";
import { aboutResponseSchema } from "./about.js";

const ABOUT = {
  version: "0.1.0",
  releaseDate: "2026-11-24",
  commit: "0123456789abcdef0123456789abcdef01234567",
  migration: { latest: "20261120190000_files_quick_access", applied: 17 },
  timeZone: "Europe/Brussels",
  lastBackup: {
    name: "lifeos-2026-11-24T02-30-00Z-daily",
    kind: "daily",
    createdAt: "2026-11-24T02:30:00.000Z",
    sizeBytes: 1048576,
  },
  backupStale: false,
};

describe("aboutResponseSchema", () => {
  it("accepts a released version with its last backup", () => {
    expect(aboutResponseSchema.parse(ABOUT)).toEqual(ABOUT);
  });

  it("accepts a development build without release date, commit, migration or backup", () => {
    const development = {
      ...ABOUT,
      version: "0.1.0-rc.1",
      releaseDate: null,
      commit: null,
      migration: { latest: null, applied: 0 },
      lastBackup: null,
      backupStale: true,
    };

    expect(aboutResponseSchema.parse(development)).toEqual(development);
  });

  it.each([
    ["a commit that is not hexadecimal", { commit: "main" }],
    ["a short commit", { commit: "abc12" }],
    ["a release date that is not a date", { releaseDate: "24/11/2026" }],
    ["an empty version", { version: "" }],
    [
      "an unknown kind of backup",
      { lastBackup: { ...ABOUT.lastBackup, kind: "weekly" } },
    ],
    ["a negative size", { lastBackup: { ...ABOUT.lastBackup, sizeBytes: -1 } }],
  ])("refuses %s", (_, change) => {
    expect(aboutResponseSchema.safeParse({ ...ABOUT, ...change }).success).toBe(
      false,
    );
  });
});
