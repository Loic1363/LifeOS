import { aboutResponseSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import {
  FakeBackupCatalog,
  FakeMigrationLevelProbe,
  TEST_BUILD,
} from "../../../test/fake-about.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { backupNameOf } from "../../domain/backups/backup-name.js";

const NOW = new Date("2026-11-24T12:00:00.000Z");

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

async function aboutWith(
  backups: FakeBackupCatalog,
  migrations = new FakeMigrationLevelProbe({
    latest: "20261120190000_files_quick_access",
    applied: 17,
  }),
) {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOW),
    backups,
    migrationLevel: migrations,
  });
  const response = await request(api.server)
    .get("/api/about")
    .expect(200)
    .expect("Cache-Control", "no-store");
  return parseBody(response, aboutResponseSchema);
}

function backupAt(instant: string, sizeBytes: number) {
  const createdAt = new Date(instant);
  return {
    name: backupNameOf("daily", createdAt),
    kind: "daily" as const,
    createdAt,
    sizeBytes,
  };
}

describe("GET /api/about", () => {
  it("answers the build, the migration level, the time zone and the latest backup", async () => {
    const about = await aboutWith(
      new FakeBackupCatalog([
        backupAt("2026-11-23T02:30:00Z", 1000),
        backupAt("2026-11-24T02:30:00Z", 2048),
      ]),
    );

    expect(about).toEqual({
      version: TEST_BUILD.version,
      releaseDate: TEST_BUILD.releaseDate,
      commit: TEST_BUILD.commit,
      migration: { latest: "20261120190000_files_quick_access", applied: 17 },
      timeZone: "Europe/Brussels",
      lastBackup: {
        name: "lifeos-2026-11-24T02-30-00Z-daily",
        kind: "daily",
        createdAt: "2026-11-24T02:30:00.000Z",
        sizeBytes: 2048,
      },
      backupStale: false,
    });
  });

  it("warns when the latest backup is older than 36 hours", async () => {
    const about = await aboutWith(
      new FakeBackupCatalog([backupAt("2026-11-22T23:00:00Z", 1000)]),
    );

    expect(about.backupStale).toBe(true);
    expect(about.lastBackup?.name).toBe("lifeos-2026-11-22T23-00-00Z-daily");
  });

  it("warns when there is no backup at all, on a database without migrations", async () => {
    const about = await aboutWith(
      new FakeBackupCatalog(),
      new FakeMigrationLevelProbe(),
    );

    expect(about).toMatchObject({
      lastBackup: null,
      backupStale: true,
      migration: { latest: null, applied: 0 },
    });
  });
});
