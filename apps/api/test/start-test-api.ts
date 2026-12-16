import {
  BACKUP_CATALOG,
  type BackupCatalog,
  type BuildInfo,
  MIGRATION_LEVEL_PROBE,
  type MigrationLevelProbe,
} from "../src/application/about/about-ports.js";
import { BACKUPS_CONFIGURATION } from "../src/interface/configuration/backups-configuration.js";
import { BUILD_CONFIGURATION } from "../src/interface/configuration/build-configuration.js";
import {
  FakeBackupCatalog,
  FakeMigrationLevelProbe,
  TEST_BACKUPS_CONFIGURATION,
  TEST_BUILD,
} from "./fake-about.js";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { CALENDAR_EVENT_REPOSITORY } from "../src/application/calendars/calendar-event-repository.js";
import { CALENDAR_REPOSITORY } from "../src/application/calendars/calendar-repository.js";
import { CLOCK } from "../src/application/clock.js";
import { DAY_LOG_REPOSITORY } from "../src/application/day-log/day-log-repository.js";
import {
  FILES_LOCK_REPOSITORY,
  PASSWORD_HASHER,
  PAUSE,
} from "../src/application/files/files-lock-ports.js";
import { STATISTICS_CHART_REPOSITORY } from "../src/application/statistics/statistics-chart-repository.js";
import { QUICK_ACCESS_REPOSITORY } from "../src/application/files/quick-access-repository.js";
import { FRESH_START_REPOSITORY } from "../src/application/fresh-start/fresh-start-repository.js";
import { GARMIN_RECORD_REPOSITORY } from "../src/application/garmin/garmin-record-repository.js";
import {
  GARMIN_SOURCE,
  type GarminSource,
  UNCONFIGURED_GARMIN_SOURCE,
} from "../src/application/garmin/garmin-source.js";
import { GARMIN_SYNC_LOG } from "../src/application/garmin/garmin-sync-log.js";
import { GOALS_REPOSITORY } from "../src/application/goals/goals-repository.js";
import { GYM_REPOSITORY } from "../src/application/gym/gym-repository.js";
import { BOOK_REPOSITORY } from "../src/application/learning/book-repository.js";
import {
  BOOK_CATALOG,
  SERIES_CATALOG,
} from "../src/application/learning/catalogs.js";
import { COVER_REPOSITORY } from "../src/application/learning/cover-image.js";
import { SERIES_REPOSITORY } from "../src/application/learning/series-repository.js";
import { VOCABULARY_REPOSITORY } from "../src/application/learning/vocabulary-repository.js";
import { MILESTONES_REPOSITORY } from "../src/application/milestones/milestones-repository.js";
import { REWARDS_REPOSITORY } from "../src/application/milestones/rewards-repository.js";
import { PEOPLE_REPOSITORY } from "../src/application/people/people-repository.js";
import { PLAN_REPOSITORY } from "../src/application/plans/plan-repository.js";
import { PROFILE_REPOSITORY } from "../src/application/profile/profile-repository.js";
import { SETTINGS_REPOSITORY } from "../src/application/settings/settings-repository.js";
import { ScryptPasswordHasher } from "../src/infrastructure/files/scrypt-password-hasher.js";
import { createDictionaryServices } from "../src/infrastructure/dictionary/create-dictionary-services.js";
import { DICTIONARY_SERVICES } from "../src/interface/learning/learning.module.js";
import {
  createBookCatalog,
  createSeriesCatalog,
} from "../src/infrastructure/catalogs/create-catalogs.js";
import { DATABASE_PROBE } from "../src/application/health/database-probe.js";
import { AppModule } from "../src/interface/app.module.js";
import {
  API_CONFIGURATION,
  type ApiConfiguration,
} from "../src/interface/configuration/api-configuration.js";
import {
  FILES_CONFIGURATION,
  type FilesConfiguration,
  loadFilesConfiguration,
} from "../src/interface/configuration/files-configuration.js";
import {
  GARMIN_CONFIGURATION,
  type GarminConfiguration,
} from "../src/interface/configuration/garmin-configuration.js";
import {
  MILESTONES_CONFIGURATION,
  type MilestonesConfiguration,
  loadMilestonesConfiguration,
} from "../src/interface/configuration/milestones-configuration.js";
import { configureApp } from "../src/interface/configure-app.js";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "./fake-calendar-repositories.js";
import { FakeCatalogServer } from "./fake-catalog-server.js";
import { FakeDatabaseProbe } from "./fake-database-probe.js";
import { FakeDayLogRepository } from "./fake-day-log-repository.js";
import { FakeFilesLockRepository } from "./fake-files-lock-repository.js";
import { FakeFreshStartRepository } from "./fake-fresh-start-repository.js";
import { FakeStatisticsChartRepository } from "./fake-statistics-chart-repository.js";
import { FakeQuickAccessRepository } from "./fake-quick-access-repository.js";
import { FakeGarminRecordRepository } from "./fake-garmin-records.js";
import { FakeGarminSyncLog } from "./fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "./fake-goals-repository.js";
import { FakeGymRepository } from "./fake-gym-repository.js";
import { FakeMilestonesRepository } from "./fake-milestones-repository.js";
import { FakePlanRepository } from "./fake-plan-repository.js";
import { FakeProfileRepository } from "./fake-profile-repository.js";
import { FakeRewardsRepository } from "./fake-rewards-repository.js";
import { FakeSettingsRepository } from "./fake-settings-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "./fake-learning-repositories.js";
import {
  METADATA_LOG,
  VIDEO_METADATA_SOURCES,
} from "../src/application/learning/video-metadata.js";
import { VIDEO_REPOSITORY } from "../src/application/learning/video-repository.js";
import { createVideoSources } from "../src/infrastructure/youtube/create-video-sources.js";
import { FixedClock } from "./fixed-clock.js";
import {
  ROAD_ACCESS,
  type RoadAccess,
  UNCONFIGURED_ROAD,
} from "../src/application/road/road-source.js";
import {
  ROAD_CONFIGURATION,
  type RoadConfiguration,
} from "../src/interface/configuration/road-configuration.js";
import { ROAD_MAP_CONFIGURATION } from "../src/interface/configuration/road-map-configuration.js";
import {
  DISK_PROBE,
  type DiskProbe,
  RELEASES_SOURCE,
  RELEASES_TOKEN_STORE,
  type ReleasesSource,
  type ReleasesTokenStore,
  UPDATER_CLIENT,
  UPDATE_PREFERENCES_STORE,
  type UpdatePreferencesStore,
  type UpdaterClient,
} from "../src/application/updates/updates-ports.js";
import {
  FakeDiskProbe,
  FakeReleasesSource,
  FakeUpdaterClient,
  MemoryPreferences,
  MemoryTokenStore,
} from "./fake-updates.js";

export interface TestUpdates {
  readonly updater?: UpdaterClient;
  readonly releases?: ReleasesSource;
  readonly tokens?: ReleasesTokenStore;
  readonly preferences?: UpdatePreferencesStore;
  readonly disk?: DiskProbe;
}

const TEST_CONFIGURATION: ApiConfiguration = {
  port: 0,
  databaseUrl: "postgresql://lifeos:unused@127.0.0.1:1/lifeos",
};

export const TEST_GARMIN_CONFIGURATION: GarminConfiguration = {
  apiKey: null,
  keyExpiresOn: null,
  syncIntervalMinutes: 0,
  baseUrl: "https://garmin.invalid",
};

export const TEST_ROAD_CONFIGURATION: RoadConfiguration = {
  source: "dawarich",
  dawarichUrl: null,
  dawarichApiKey: null,
};

export const TEST_SCRYPT_COST = { N: 1024, r: 8, p: 1 };

export const UNUSED_THUMBNAIL_CACHE = join(
  tmpdir(),
  "lifeos-test-thumbnails-unused",
);

export function testFilesConfiguration(
  changes: Partial<FilesConfiguration> = {},
): FilesConfiguration {
  return {
    ...loadFilesConfiguration({}),
    root: null,
    cachePath: UNUSED_THUMBNAIL_CACHE,
    ...changes,
  };
}

export interface TestApi {
  readonly app: NestExpressApplication;
  readonly server: Server;
}

export async function startTestApi(parts: {
  readonly dayLogs: FakeDayLogRepository;
  readonly goals: FakeGoalsRepository;
  readonly clock: FixedClock;
  readonly garminRecords?: FakeGarminRecordRepository;
  readonly garminSyncLog?: FakeGarminSyncLog;
  readonly garminSource?: GarminSource;
  readonly garminConfiguration?: GarminConfiguration;
  readonly calendars?: FakeCalendarRepository;
  readonly calendarEvents?: FakeCalendarEventRepository;
  readonly learning?: FakeLearningStore;
  readonly catalogServer?: FakeCatalogServer;
  readonly youtubeApiKey?: string | null;
  readonly metadataWarnings?: string[];
  readonly gym?: FakeGymRepository;
  readonly milestones?: FakeMilestonesRepository;
  readonly rewards?: FakeRewardsRepository;
  readonly milestonesConfiguration?: MilestonesConfiguration;
  readonly settings?: FakeSettingsRepository;
  readonly profile?: FakeProfileRepository;
  readonly files?: Partial<FilesConfiguration>;
  readonly filesLock?: FakeFilesLockRepository;
  readonly quickAccess?: FakeQuickAccessRepository;
  readonly statisticsCharts?: FakeStatisticsChartRepository;
  readonly pauses?: number[];
  readonly build?: BuildInfo;
  readonly migrationLevel?: MigrationLevelProbe;
  readonly backups?: BackupCatalog;
  readonly updates?: TestUpdates;
  readonly freshStart?: FakeFreshStartRepository;
  readonly plans?: FakePlanRepository;
  readonly roadAccess?: RoadAccess;
  readonly roadMapFile?: string;
}): Promise<TestApi> {
  const calendarEvents =
    parts.calendarEvents ?? new FakeCalendarEventRepository();
  const learning = parts.learning ?? createFakeLearningStore();
  const transport = {
    fetch: (parts.catalogServer ?? new FakeCatalogServer()).fetch,
    pause: () => Promise.resolve(),
  };
  const catalogSettings = { openLibraryContact: null, ...transport };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(API_CONFIGURATION)
    .useValue(TEST_CONFIGURATION)
    .overrideProvider(DATABASE_PROBE)
    .useValue(new FakeDatabaseProbe(true))
    .overrideProvider(BUILD_CONFIGURATION)
    .useValue(parts.build ?? TEST_BUILD)
    .overrideProvider(BACKUPS_CONFIGURATION)
    .useValue(TEST_BACKUPS_CONFIGURATION)
    .overrideProvider(MIGRATION_LEVEL_PROBE)
    .useValue(parts.migrationLevel ?? new FakeMigrationLevelProbe())
    .overrideProvider(BACKUP_CATALOG)
    .useValue(parts.backups ?? new FakeBackupCatalog())
    .overrideProvider(DAY_LOG_REPOSITORY)
    .useValue(parts.dayLogs)
    .overrideProvider(PEOPLE_REPOSITORY)
    .useValue(parts.dayLogs)
    .overrideProvider(FRESH_START_REPOSITORY)
    .useValue(parts.freshStart ?? new FakeFreshStartRepository())
    .overrideProvider(PLAN_REPOSITORY)
    .useValue(parts.plans ?? new FakePlanRepository())
    .overrideProvider(GOALS_REPOSITORY)
    .useValue(parts.goals)
    .overrideProvider(GYM_REPOSITORY)
    .useValue(parts.gym ?? new FakeGymRepository())
    .overrideProvider(MILESTONES_CONFIGURATION)
    .useValue(parts.milestonesConfiguration ?? loadMilestonesConfiguration({}))
    .overrideProvider(MILESTONES_REPOSITORY)
    .useValue(parts.milestones ?? new FakeMilestonesRepository())
    .overrideProvider(REWARDS_REPOSITORY)
    .useValue(parts.rewards ?? new FakeRewardsRepository())
    .overrideProvider(SETTINGS_REPOSITORY)
    .useValue(parts.settings ?? new FakeSettingsRepository())
    .overrideProvider(PROFILE_REPOSITORY)
    .useValue(parts.profile ?? new FakeProfileRepository())
    .overrideProvider(FILES_CONFIGURATION)
    .useValue(testFilesConfiguration(parts.files))
    .overrideProvider(FILES_LOCK_REPOSITORY)
    .useValue(parts.filesLock ?? new FakeFilesLockRepository())
    .overrideProvider(QUICK_ACCESS_REPOSITORY)
    .useValue(parts.quickAccess ?? new FakeQuickAccessRepository())
    .overrideProvider(STATISTICS_CHART_REPOSITORY)
    .useValue(parts.statisticsCharts ?? new FakeStatisticsChartRepository())
    .overrideProvider(PASSWORD_HASHER)
    .useValue(new ScryptPasswordHasher(TEST_SCRYPT_COST))
    .overrideProvider(PAUSE)
    .useValue((milliseconds: number) => {
      parts.pauses?.push(milliseconds);
      return Promise.resolve();
    })
    .overrideProvider(CLOCK)
    .useValue(parts.clock)
    .overrideProvider(ROAD_CONFIGURATION)
    .useValue(TEST_ROAD_CONFIGURATION)
    .overrideProvider(ROAD_MAP_CONFIGURATION)
    .useValue({ file: parts.roadMapFile ?? null })
    .overrideProvider(ROAD_ACCESS)
    .useValue(parts.roadAccess ?? UNCONFIGURED_ROAD)
    .overrideProvider(UPDATER_CLIENT)
    .useValue(parts.updates?.updater ?? new FakeUpdaterClient(false))
    .overrideProvider(RELEASES_SOURCE)
    .useValue(parts.updates?.releases ?? new FakeReleasesSource(false))
    .overrideProvider(RELEASES_TOKEN_STORE)
    .useValue(parts.updates?.tokens ?? new MemoryTokenStore())
    .overrideProvider(UPDATE_PREFERENCES_STORE)
    .useValue(parts.updates?.preferences ?? new MemoryPreferences())
    .overrideProvider(DISK_PROBE)
    .useValue(parts.updates?.disk ?? new FakeDiskProbe())
    .overrideProvider(GARMIN_CONFIGURATION)
    .useValue(parts.garminConfiguration ?? TEST_GARMIN_CONFIGURATION)
    .overrideProvider(GARMIN_RECORD_REPOSITORY)
    .useValue(parts.garminRecords ?? new FakeGarminRecordRepository())
    .overrideProvider(GARMIN_SYNC_LOG)
    .useValue(parts.garminSyncLog ?? new FakeGarminSyncLog())
    .overrideProvider(GARMIN_SOURCE)
    .useValue(parts.garminSource ?? UNCONFIGURED_GARMIN_SOURCE)
    .overrideProvider(CALENDAR_EVENT_REPOSITORY)
    .useValue(calendarEvents)
    .overrideProvider(CALENDAR_REPOSITORY)
    .useValue(parts.calendars ?? new FakeCalendarRepository(calendarEvents))
    .overrideProvider(SERIES_REPOSITORY)
    .useValue(learning.series)
    .overrideProvider(BOOK_REPOSITORY)
    .useValue(learning.books)
    .overrideProvider(COVER_REPOSITORY)
    .useValue(learning.covers)
    .overrideProvider(SERIES_CATALOG)
    .useValue(createSeriesCatalog(catalogSettings))
    .overrideProvider(BOOK_CATALOG)
    .useValue(createBookCatalog(catalogSettings))
    .overrideProvider(VOCABULARY_REPOSITORY)
    .useValue(learning.vocabulary)
    .overrideProvider(VIDEO_REPOSITORY)
    .useValue(learning.videos)
    .overrideProvider(VIDEO_METADATA_SOURCES)
    .useValue(
      createVideoSources({
        youtubeApiKey: parts.youtubeApiKey ?? null,
        fetch: transport.fetch,
      }),
    )
    .overrideProvider(METADATA_LOG)
    .useValue({
      warn: (message: string) => {
        parts.metadataWarnings?.push(message);
      },
    })
    .overrideProvider(DICTIONARY_SERVICES)
    .useValue(
      createDictionaryServices({
        deeplApiKey: null,
        myMemoryContact: null,
        ...transport,
      }),
    )
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return { app, server: app.getHttpServer() };
}
