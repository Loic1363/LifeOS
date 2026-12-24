import { PrismaPlanRepository } from "../../infrastructure/database/prisma-plan-repository.js";
import type { Clock } from "../../application/clock.js";
import type { SettingsRepository } from "../../application/settings/settings-repository.js";
import { DemoDataSeeding } from "../../application/demo/demo-data-seeding.js";
import { SystemClock } from "../../infrastructure/clock/system-clock.js";
import { createPrismaClient } from "../../infrastructure/database/create-prisma-client.js";
import { PrismaBookRepository } from "../../infrastructure/database/prisma-book-repository.js";
import { PrismaCalendarEventRepository } from "../../infrastructure/database/prisma-calendar-event-repository.js";
import { PrismaCalendarRepository } from "../../infrastructure/database/prisma-calendar-repository.js";
import { PrismaDayLogRepository } from "../../infrastructure/database/prisma-day-log-repository.js";
import { PrismaFreshStartRepository } from "../../infrastructure/database/prisma-fresh-start-repository.js";
import { PrismaGarminRecordRepository } from "../../infrastructure/database/prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "../../infrastructure/database/prisma-garmin-sync-log.js";
import { PrismaGoalsRepository } from "../../infrastructure/database/prisma-goals-repository.js";
import { PrismaGymRepository } from "../../infrastructure/database/prisma-gym-repository.js";
import { PrismaMilestonesRepository } from "../../infrastructure/database/prisma-milestones-repository.js";
import { PrismaProfileRepository } from "../../infrastructure/database/prisma-profile-repository.js";
import { PrismaRewardsRepository } from "../../infrastructure/database/prisma-rewards-repository.js";
import { PrismaSeriesRepository } from "../../infrastructure/database/prisma-series-repository.js";
import { PrismaSettingsRepository } from "../../infrastructure/database/prisma-settings-repository.js";
import { PrismaVideoRepository } from "../../infrastructure/database/prisma-video-repository.js";
import { PrismaVocabularyRepository } from "../../infrastructure/database/prisma-vocabulary-repository.js";

export { summarizeDemoData } from "../../application/demo/demo-data-summary.js";
export { generateDemoData } from "../../application/demo/generate-demo-data.js";
export { defaultEntryDate } from "../../domain/calendar/entry-date.js";

export interface DemoDataDatabase {
  readonly clock: Clock;
  readonly seeding: DemoDataSeeding;
  readonly settings: SettingsRepository;
  close(): Promise<void>;
}

export function openDemoDataDatabase(databaseUrl: string): DemoDataDatabase {
  const prisma = createPrismaClient(databaseUrl);
  const clock = new SystemClock();
  const settings = new PrismaSettingsRepository(prisma);
  return {
    clock,
    settings,
    seeding: new DemoDataSeeding(
      new PrismaDayLogRepository(prisma),
      new PrismaGoalsRepository(prisma),
      clock,
      new PrismaGarminRecordRepository(prisma),
      new PrismaGarminSyncLog(prisma),
      new PrismaCalendarRepository(prisma),
      new PrismaCalendarEventRepository(prisma),
      new PrismaSeriesRepository(prisma),
      new PrismaBookRepository(prisma),
      new PrismaVideoRepository(prisma),
      new PrismaVocabularyRepository(prisma),
      new PrismaGymRepository(prisma),
      new PrismaMilestonesRepository(prisma),
      new PrismaRewardsRepository(prisma),
      settings,
      new PrismaProfileRepository(prisma),
      new PrismaPlanRepository(prisma),
      new PrismaFreshStartRepository(prisma),
    ),
    close: () => prisma.$disconnect(),
  };
}
