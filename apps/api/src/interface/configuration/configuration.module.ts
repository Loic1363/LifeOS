import { Global, Logger, Module } from "@nestjs/common";
import {
  API_CONFIGURATION,
  loadApiConfiguration,
} from "./api-configuration.js";
import {
  BACKUPS_CONFIGURATION,
  loadBackupsConfiguration,
} from "./backups-configuration.js";
import {
  BUILD_CONFIGURATION,
  loadBuildConfiguration,
} from "./build-configuration.js";
import {
  CATALOG_CONFIGURATION,
  loadCatalogConfiguration,
} from "./catalog-configuration.js";
import {
  DICTIONARY_CONFIGURATION,
  loadDictionaryConfiguration,
} from "./dictionary-configuration.js";
import {
  FILES_CONFIGURATION,
  loadFilesConfiguration,
} from "./files-configuration.js";
import {
  GARMIN_CONFIGURATION,
  loadGarminConfiguration,
} from "./garmin-configuration.js";

import {
  ROAD_CONFIGURATION,
  loadRoadConfiguration,
} from "./road-configuration.js";
import {
  ROAD_MAP_CONFIGURATION,
  loadRoadMapConfiguration,
} from "./road-map-configuration.js";
import {
  UPDATES_CONFIGURATION,
  loadUpdatesConfiguration,
} from "./updates-configuration.js";
import {
  VIDEO_CONFIGURATION,
  loadVideoConfiguration,
} from "./video-configuration.js";
import {
  MILESTONES_CONFIGURATION,
  type MilestonesConfiguration,
  loadMilestonesConfiguration,
} from "./milestones-configuration.js";

function milestonesConfigurationWithOverridesLogged(): MilestonesConfiguration {
  const configuration = loadMilestonesConfiguration(process.env);
  for (const path of configuration.overridden) {
    Logger.log(`Using the override ${path}`, "Configuration");
  }
  return configuration;
}

@Global()
@Module({
  providers: [
    {
      provide: API_CONFIGURATION,
      useFactory: () => loadApiConfiguration(process.env),
    },
    {
      provide: GARMIN_CONFIGURATION,
      useFactory: () => loadGarminConfiguration(process.env),
    },
    {
      provide: CATALOG_CONFIGURATION,
      useFactory: () => loadCatalogConfiguration(process.env),
    },
    {
      provide: DICTIONARY_CONFIGURATION,
      useFactory: () => loadDictionaryConfiguration(process.env),
    },
    {
      provide: VIDEO_CONFIGURATION,
      useFactory: () => loadVideoConfiguration(process.env),
    },
    {
      provide: ROAD_CONFIGURATION,
      useFactory: () => loadRoadConfiguration(process.env),
    },
    {
      provide: ROAD_MAP_CONFIGURATION,
      useFactory: () => loadRoadMapConfiguration(process.env),
    },
    {
      provide: MILESTONES_CONFIGURATION,
      useFactory: milestonesConfigurationWithOverridesLogged,
    },
    {
      provide: FILES_CONFIGURATION,
      useFactory: () => loadFilesConfiguration(process.env),
    },
    {
      provide: BUILD_CONFIGURATION,
      useFactory: () => loadBuildConfiguration(process.env),
    },
    {
      provide: BACKUPS_CONFIGURATION,
      useFactory: () => loadBackupsConfiguration(process.env),
    },
    {
      provide: UPDATES_CONFIGURATION,
      useFactory: () => loadUpdatesConfiguration(process.env),
    },
  ],
  exports: [
    API_CONFIGURATION,
    GARMIN_CONFIGURATION,
    CATALOG_CONFIGURATION,
    DICTIONARY_CONFIGURATION,
    VIDEO_CONFIGURATION,
    ROAD_CONFIGURATION,
    ROAD_MAP_CONFIGURATION,
    MILESTONES_CONFIGURATION,
    FILES_CONFIGURATION,
    BUILD_CONFIGURATION,
    BACKUPS_CONFIGURATION,
    UPDATES_CONFIGURATION,
  ],
})
export class ConfigurationModule {}
