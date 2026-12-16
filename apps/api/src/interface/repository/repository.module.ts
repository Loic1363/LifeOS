import { Module } from "@nestjs/common";
import { CALENDAR_EVENT_REPOSITORY } from "../../application/calendars/calendar-event-repository.js";
import { CALENDAR_REPOSITORY } from "../../application/calendars/calendar-repository.js";
import { DAY_LOG_REPOSITORY } from "../../application/day-log/day-log-repository.js";
import { FILES_LOCK_REPOSITORY } from "../../application/files/files-lock-ports.js";
import { STATISTICS_CHART_REPOSITORY } from "../../application/statistics/statistics-chart-repository.js";
import { QUICK_ACCESS_REPOSITORY } from "../../application/files/quick-access-repository.js";
import { FRESH_START_REPOSITORY } from "../../application/fresh-start/fresh-start-repository.js";
import { TRACKING_START_READER } from "../../application/fresh-start/tracking-start-reader.js";
import { GARMIN_RECORD_REPOSITORY } from "../../application/garmin/garmin-record-repository.js";
import { GARMIN_SYNC_LOG } from "../../application/garmin/garmin-sync-log.js";
import { GOALS_REPOSITORY } from "../../application/goals/goals-repository.js";
import { GYM_REPOSITORY } from "../../application/gym/gym-repository.js";
import { BOOK_REPOSITORY } from "../../application/learning/book-repository.js";
import { COVER_REPOSITORY } from "../../application/learning/cover-image.js";
import { SERIES_REPOSITORY } from "../../application/learning/series-repository.js";
import { VIDEO_REPOSITORY } from "../../application/learning/video-repository.js";
import { VOCABULARY_REPOSITORY } from "../../application/learning/vocabulary-repository.js";
import { MILESTONES_REPOSITORY } from "../../application/milestones/milestones-repository.js";
import { REWARDS_REPOSITORY } from "../../application/milestones/rewards-repository.js";
import { PLAN_REPOSITORY } from "../../application/plans/plan-repository.js";
import { PEOPLE_REPOSITORY } from "../../application/people/people-repository.js";
import { PROFILE_REPOSITORY } from "../../application/profile/profile-repository.js";
import { SETTINGS_REPOSITORY } from "../../application/settings/settings-repository.js";
import type { PrismaClient } from "../../infrastructure/database/generated/prisma/client.js";
import { PrismaCalendarEventRepository } from "../../infrastructure/database/prisma-calendar-event-repository.js";
import { PrismaBookRepository } from "../../infrastructure/database/prisma-book-repository.js";
import { PrismaCalendarRepository } from "../../infrastructure/database/prisma-calendar-repository.js";
import { PrismaCoverRepository } from "../../infrastructure/database/prisma-cover-repository.js";
import { PrismaDayLogRepository } from "../../infrastructure/database/prisma-day-log-repository.js";
import { PrismaFilesLockRepository } from "../../infrastructure/database/prisma-files-lock-repository.js";
import { PrismaFreshStartRepository } from "../../infrastructure/database/prisma-fresh-start-repository.js";
import { PrismaGarminRecordRepository } from "../../infrastructure/database/prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "../../infrastructure/database/prisma-garmin-sync-log.js";
import { PrismaGoalsRepository } from "../../infrastructure/database/prisma-goals-repository.js";
import { PrismaGymRepository } from "../../infrastructure/database/prisma-gym-repository.js";
import { PrismaMilestonesRepository } from "../../infrastructure/database/prisma-milestones-repository.js";
import { PrismaRewardsRepository } from "../../infrastructure/database/prisma-rewards-repository.js";
import { PrismaPeopleRepository } from "../../infrastructure/database/prisma-people-repository.js";
import { PrismaPlanRepository } from "../../infrastructure/database/prisma-plan-repository.js";
import { PrismaProfileRepository } from "../../infrastructure/database/prisma-profile-repository.js";
import { PrismaStatisticsChartRepository } from "../../infrastructure/database/prisma-statistics-chart-repository.js";
import { PrismaQuickAccessRepository } from "../../infrastructure/database/prisma-quick-access-repository.js";
import { PrismaSeriesRepository } from "../../infrastructure/database/prisma-series-repository.js";
import { PrismaSettingsRepository } from "../../infrastructure/database/prisma-settings-repository.js";
import { PrismaVideoRepository } from "../../infrastructure/database/prisma-video-repository.js";
import { PrismaVocabularyRepository } from "../../infrastructure/database/prisma-vocabulary-repository.js";
import { DatabaseModule, PRISMA_CLIENT } from "../database/database.module.js";

@Module({
  imports: [DatabaseModule],
  providers: [
    {
      provide: DAY_LOG_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaDayLogRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: FRESH_START_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaFreshStartRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    { provide: TRACKING_START_READER, useExisting: FRESH_START_REPOSITORY },
    {
      provide: PEOPLE_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaPeopleRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: MILESTONES_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaMilestonesRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: REWARDS_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaRewardsRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: GOALS_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaGoalsRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: GARMIN_RECORD_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaGarminRecordRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: GARMIN_SYNC_LOG,
      useFactory: (prisma: PrismaClient) => new PrismaGarminSyncLog(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: CALENDAR_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaCalendarRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: CALENDAR_EVENT_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaCalendarEventRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: SERIES_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaSeriesRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: BOOK_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaBookRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: VIDEO_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaVideoRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: VOCABULARY_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaVocabularyRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: GYM_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaGymRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: COVER_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaCoverRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: SETTINGS_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaSettingsRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: PROFILE_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaProfileRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: FILES_LOCK_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaFilesLockRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: PLAN_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaPlanRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: QUICK_ACCESS_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaQuickAccessRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: STATISTICS_CHART_REPOSITORY,
      useFactory: (prisma: PrismaClient) =>
        new PrismaStatisticsChartRepository(prisma),
      inject: [PRISMA_CLIENT],
    },
  ],
  exports: [
    FRESH_START_REPOSITORY,
    TRACKING_START_READER,
    DAY_LOG_REPOSITORY,
    PEOPLE_REPOSITORY,
    GOALS_REPOSITORY,
    GARMIN_RECORD_REPOSITORY,
    GARMIN_SYNC_LOG,
    CALENDAR_REPOSITORY,
    CALENDAR_EVENT_REPOSITORY,
    SERIES_REPOSITORY,
    BOOK_REPOSITORY,
    COVER_REPOSITORY,
    VIDEO_REPOSITORY,
    VOCABULARY_REPOSITORY,
    GYM_REPOSITORY,
    MILESTONES_REPOSITORY,
    REWARDS_REPOSITORY,
    SETTINGS_REPOSITORY,
    PROFILE_REPOSITORY,
    FILES_LOCK_REPOSITORY,
    QUICK_ACCESS_REPOSITORY,
    STATISTICS_CHART_REPOSITORY,
    PLAN_REPOSITORY,
  ],
})
export class RepositoryModule {}
