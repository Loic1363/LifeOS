import { PrismaPlanRepository } from "./prisma-plan-repository.js";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { DemoDataSeeding } from "../../application/demo/demo-data-seeding.js";
import { generateDemoData } from "../../application/demo/generate-demo-data.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { PrismaBookRepository } from "./prisma-book-repository.js";
import { PrismaCalendarEventRepository } from "./prisma-calendar-event-repository.js";
import { PrismaCalendarRepository } from "./prisma-calendar-repository.js";
import { PrismaDayLogRepository } from "./prisma-day-log-repository.js";
import { PrismaGarminRecordRepository } from "./prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "./prisma-garmin-sync-log.js";
import { PrismaGoalsRepository } from "./prisma-goals-repository.js";
import { PrismaGymRepository } from "./prisma-gym-repository.js";
import { PrismaMilestonesRepository } from "./prisma-milestones-repository.js";
import { PrismaProfileRepository } from "./prisma-profile-repository.js";
import { PrismaRewardsRepository } from "./prisma-rewards-repository.js";
import { PrismaSeriesRepository } from "./prisma-series-repository.js";
import { PrismaSettingsRepository } from "./prisma-settings-repository.js";
import { PrismaVideoRepository } from "./prisma-video-repository.js";
import { PrismaVocabularyRepository } from "./prisma-vocabulary-repository.js";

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

describe("the demo Garmin data in the database", () => {
  it("passes every check constraint and replaces what was there", async () => {
    const syncLog = new PrismaGarminSyncLog(prisma);
    const seeding = new DemoDataSeeding(
      new PrismaDayLogRepository(prisma),
      new PrismaGoalsRepository(prisma),
      new FixedClock(NOW),
      new PrismaGarminRecordRepository(prisma),
      syncLog,
      new PrismaCalendarRepository(prisma),
      new PrismaCalendarEventRepository(prisma),
      new PrismaSeriesRepository(prisma),
      new PrismaBookRepository(prisma),
      new PrismaVideoRepository(prisma),
      new PrismaVocabularyRepository(prisma),
      new PrismaGymRepository(prisma),
      new PrismaMilestonesRepository(prisma),
      new PrismaRewardsRepository(prisma),
      new PrismaSettingsRepository(prisma),
      new PrismaProfileRepository(prisma),
      new PrismaPlanRepository(prisma),
    );
    await syncLog.start("manual", { from: TODAY, to: TODAY }, NOW);
    const demo = generateDemoData(TODAY);

    await seeding.replaceEverythingWith(demo);

    expect(await prisma.garminDailySummary.count()).toBe(
      demo.garmin.dailySummaries.length,
    );
    expect(await prisma.garminSleep.count()).toBe(demo.garmin.sleeps.length);
    expect(await prisma.garminActivity.count()).toBe(
      demo.garmin.activities.length,
    );
    expect(await prisma.garminSync.count()).toBe(0);
    expect(
      await prisma.calendar.findMany({
        select: { name: true, isDefault: true },
      }),
    ).toEqual([{ name: "My calendar", isDefault: true }]);
    expect(await prisma.calendarEvent.count()).toBe(
      demo.calendar.events.length,
    );
  }, 120_000);
});
