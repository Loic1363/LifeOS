import { Global, Module } from "@nestjs/common";
import {
  API_CONFIGURATION,
  loadApiConfiguration,
} from "./api-configuration.js";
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
  MILESTONES_CONFIGURATION,
  loadMilestonesConfiguration,
} from "./milestones-configuration.js";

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
      provide: MILESTONES_CONFIGURATION,
      useFactory: () => loadMilestonesConfiguration(process.env),
    },
    {
      provide: FILES_CONFIGURATION,
      useFactory: () => loadFilesConfiguration(process.env),
    },
  ],
  exports: [
    API_CONFIGURATION,
    GARMIN_CONFIGURATION,
    CATALOG_CONFIGURATION,
    DICTIONARY_CONFIGURATION,
    MILESTONES_CONFIGURATION,
    FILES_CONFIGURATION,
  ],
})
export class ConfigurationModule {}
