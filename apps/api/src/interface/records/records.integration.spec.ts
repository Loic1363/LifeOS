import { recordsResponseSchema } from "@lifeos/contracts";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { demoStores } from "../../../test/demo-stores.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { DemoDataSeeding } from "../../application/demo/demo-data-seeding.js";
import { generateDemoData } from "../../application/demo/generate-demo-data.js";
import { GetRecords } from "../../application/records/get-records.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { toRecordsResponse } from "./records-response.js";
import { PrismaBookRepository } from "../../infrastructure/database/prisma-book-repository.js";
import { PrismaCalendarEventRepository } from "../../infrastructure/database/prisma-calendar-event-repository.js";
import { PrismaCalendarRepository } from "../../infrastructure/database/prisma-calendar-repository.js";
import { PrismaDayLogRepository } from "../../infrastructure/database/prisma-day-log-repository.js";
import { PrismaGarminRecordRepository } from "../../infrastructure/database/prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "../../infrastructure/database/prisma-garmin-sync-log.js";
import { PrismaGoalsRepository } from "../../infrastructure/database/prisma-goals-repository.js";
import { PrismaGymRepository } from "../../infrastructure/database/prisma-gym-repository.js";
import { PrismaMilestonesRepository } from "../../infrastructure/database/prisma-milestones-repository.js";
import { PrismaPlanRepository } from "../../infrastructure/database/prisma-plan-repository.js";
import { PrismaProfileRepository } from "../../infrastructure/database/prisma-profile-repository.js";
import { PrismaRewardsRepository } from "../../infrastructure/database/prisma-rewards-repository.js";
import { PrismaSeriesRepository } from "../../infrastructure/database/prisma-series-repository.js";
import { PrismaSettingsRepository } from "../../infrastructure/database/prisma-settings-repository.js";
import { PrismaVideoRepository } from "../../infrastructure/database/prisma-video-repository.js";
import { PrismaVocabularyRepository } from "../../infrastructure/database/prisma-vocabulary-repository.js";

const prisma = createTestPrismaClient();
const TODAY = unsafeCalendarDate(2026, 11, 13);
const NOW = new Date("2026-11-13T18:00:00Z");

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("the records of the demo year in the database", () => {
  it("are the records computed from the same data in memory, and fit the contract", async () => {
    const clock = new FixedClock(NOW);
    const dayLogs = new PrismaDayLogRepository(prisma);
    const garminRecords = new PrismaGarminRecordRepository(prisma);
    const gym = new PrismaGymRepository(prisma);
    await new DemoDataSeeding(
      dayLogs,
      new PrismaGoalsRepository(prisma),
      clock,
      garminRecords,
      new PrismaGarminSyncLog(prisma),
      new PrismaCalendarRepository(prisma),
      new PrismaCalendarEventRepository(prisma),
      new PrismaSeriesRepository(prisma),
      new PrismaBookRepository(prisma),
      new PrismaVideoRepository(prisma),
      new PrismaVocabularyRepository(prisma),
      gym,
      new PrismaMilestonesRepository(prisma),
      new PrismaRewardsRepository(prisma),
      new PrismaSettingsRepository(prisma),
      new PrismaProfileRepository(prisma),
      new PrismaPlanRepository(prisma),
    ).replaceEverythingWith(generateDemoData(TODAY));
    const stores = await demoStores(TODAY, clock);

    const stored = await new GetRecords(
      dayLogs,
      garminRecords,
      gym,
      clock,
    ).execute();
    const inMemory = await new GetRecords(
      stores.dayLogs,
      stores.garminRecords,
      stores.gym,
      clock,
    ).execute();

    expect(stored).toEqual(inMemory);
    expect(stored.lowestWeight).not.toBeNull();
    expect(stored.mostSteps).not.toBeNull();
    expect(stored.bestRunningWeek).not.toBeNull();
    expect(stored.mostGymSessions).not.toBeNull();
    expect(
      recordsResponseSchema.safeParse(toRecordsResponse(stored)).success,
    ).toBe(true);
  }, 120_000);
});
