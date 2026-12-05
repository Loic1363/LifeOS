import { Logger, Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  BOOK_REPOSITORY,
  type BookRepository,
} from "../../application/learning/book-repository.js";
import {
  BOOK_CATALOG,
  type BookCatalog,
  SERIES_CATALOG,
  type SeriesCatalog,
} from "../../application/learning/catalogs.js";
import {
  COVER_REPOSITORY,
  type CoverRepository,
} from "../../application/learning/cover-image.js";
import { GetCover } from "../../application/learning/get-cover.js";
import { GetEnglishWeek } from "../../application/learning/get-english-week.js";
import {
  DICTIONARY,
  type Dictionary,
  PRONUNCIATION_SOURCE,
  type PronunciationSource,
  TRANSLATOR,
  type Translator,
} from "../../application/learning/dictionary.js";
import { GetLearningDay } from "../../application/learning/get-learning-day.js";
import { LookUpWord } from "../../application/learning/look-up-word.js";
import { ManageBooks } from "../../application/learning/manage-books.js";
import { ManageReadingProgress } from "../../application/learning/manage-reading-progress.js";
import { ManageSeries } from "../../application/learning/manage-series.js";
import { ManageVideos } from "../../application/learning/manage-videos.js";
import { ManageViewings } from "../../application/learning/manage-viewings.js";
import { ManageVocabulary } from "../../application/learning/manage-vocabulary.js";
import { PreviewVideo } from "../../application/learning/preview-video.js";
import {
  SERIES_REPOSITORY,
  type SeriesRepository,
} from "../../application/learning/series-repository.js";
import {
  METADATA_LOG,
  type MetadataLog,
  VIDEO_METADATA_SOURCES,
  type VideoMetadataSources,
} from "../../application/learning/video-metadata.js";
import {
  VIDEO_REPOSITORY,
  type VideoRepository,
} from "../../application/learning/video-repository.js";
import {
  VOCABULARY_REPOSITORY,
  type VocabularyRepository,
} from "../../application/learning/vocabulary-repository.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
import {
  type DictionaryServices,
  createDictionaryServices,
} from "../../infrastructure/dictionary/create-dictionary-services.js";
import {
  createBookCatalog,
  createSeriesCatalog,
} from "../../infrastructure/catalogs/create-catalogs.js";
import { createVideoSources } from "../../infrastructure/youtube/create-video-sources.js";
import { ClockModule } from "../clock/clock.module.js";
import {
  CATALOG_CONFIGURATION,
  type CatalogConfiguration,
} from "../configuration/catalog-configuration.js";
import {
  DICTIONARY_CONFIGURATION,
  type DictionaryConfiguration,
} from "../configuration/dictionary-configuration.js";
import {
  VIDEO_CONFIGURATION,
  type VideoConfiguration,
  YOUTUBE_API_KEY_VARIABLE,
} from "../configuration/video-configuration.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { BooksController } from "./books.controller.js";
import { LearningDayController } from "./learning-day.controller.js";
import { SeriesController } from "./series.controller.js";
import { VideosController } from "./videos.controller.js";
import { VocabularyController } from "./vocabulary.controller.js";

export const DICTIONARY_SERVICES = Symbol("DictionaryServices");
export const VIDEO_METADATA_LOG_CONTEXT = "VideoMetadata";
export const NO_YOUTUBE_KEY_NOTICE = `${YOUTUBE_API_KEY_VARIABLE} is not set: the duration of a video is typed by hand`;

function videoSourcesWithKeyNoticed(
  configuration: VideoConfiguration,
): VideoMetadataSources {
  if (configuration.youtubeApiKey === null) {
    Logger.log(NO_YOUTUBE_KEY_NOTICE, VIDEO_METADATA_LOG_CONTEXT);
  }
  return createVideoSources(configuration);
}

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [
    SeriesController,
    BooksController,
    LearningDayController,
    VocabularyController,
    VideosController,
  ],
  providers: [
    {
      provide: SERIES_CATALOG,
      useFactory: (configuration: CatalogConfiguration) =>
        createSeriesCatalog(configuration),
      inject: [CATALOG_CONFIGURATION],
    },
    {
      provide: BOOK_CATALOG,
      useFactory: (configuration: CatalogConfiguration) =>
        createBookCatalog(configuration),
      inject: [CATALOG_CONFIGURATION],
    },
    {
      provide: ManageSeries,
      useFactory: (
        series: SeriesRepository,
        catalog: SeriesCatalog,
        clock: Clock,
      ) => new ManageSeries(series, catalog, clock),
      inject: [SERIES_REPOSITORY, SERIES_CATALOG, CLOCK],
    },
    {
      provide: ManageViewings,
      useFactory: (series: SeriesRepository, clock: Clock) =>
        new ManageViewings(series, clock),
      inject: [SERIES_REPOSITORY, CLOCK],
    },
    {
      provide: ManageBooks,
      useFactory: (books: BookRepository, catalog: BookCatalog, clock: Clock) =>
        new ManageBooks(books, catalog, clock),
      inject: [BOOK_REPOSITORY, BOOK_CATALOG, CLOCK],
    },
    {
      provide: ManageReadingProgress,
      useFactory: (books: BookRepository, clock: Clock) =>
        new ManageReadingProgress(books, clock),
      inject: [BOOK_REPOSITORY, CLOCK],
    },
    {
      provide: GetLearningDay,
      useFactory: (
        series: SeriesRepository,
        books: BookRepository,
        vocabulary: VocabularyRepository,
        clock: Clock,
      ) => new GetLearningDay(series, books, vocabulary, clock),
      inject: [
        SERIES_REPOSITORY,
        BOOK_REPOSITORY,
        VOCABULARY_REPOSITORY,
        CLOCK,
      ],
    },
    {
      provide: DICTIONARY_SERVICES,
      useFactory: (configuration: DictionaryConfiguration) =>
        createDictionaryServices(configuration),
      inject: [DICTIONARY_CONFIGURATION],
    },
    {
      provide: DICTIONARY,
      useFactory: (services: DictionaryServices) => services.dictionary,
      inject: [DICTIONARY_SERVICES],
    },
    {
      provide: TRANSLATOR,
      useFactory: (services: DictionaryServices) => services.translator,
      inject: [DICTIONARY_SERVICES],
    },
    {
      provide: PRONUNCIATION_SOURCE,
      useFactory: (services: DictionaryServices) => services.pronunciations,
      inject: [DICTIONARY_SERVICES],
    },
    {
      provide: LookUpWord,
      useFactory: (
        dictionary: Dictionary,
        translator: Translator,
        pronunciations: PronunciationSource,
      ) => new LookUpWord(dictionary, translator, pronunciations),
      inject: [DICTIONARY, TRANSLATOR, PRONUNCIATION_SOURCE],
    },
    {
      provide: ManageVocabulary,
      useFactory: (
        vocabulary: VocabularyRepository,
        pronunciations: PronunciationSource,
        clock: Clock,
      ) => new ManageVocabulary(vocabulary, pronunciations, clock),
      inject: [VOCABULARY_REPOSITORY, PRONUNCIATION_SOURCE, CLOCK],
    },
    {
      provide: VIDEO_METADATA_SOURCES,
      useFactory: videoSourcesWithKeyNoticed,
      inject: [VIDEO_CONFIGURATION],
    },
    {
      provide: METADATA_LOG,
      useFactory: (): MetadataLog => ({
        warn: (message) => {
          Logger.warn(message, VIDEO_METADATA_LOG_CONTEXT);
        },
      }),
    },
    {
      provide: PreviewVideo,
      useFactory: (
        sources: VideoMetadataSources,
        videos: VideoRepository,
        log: MetadataLog,
      ) => new PreviewVideo(sources, videos, log),
      inject: [VIDEO_METADATA_SOURCES, VIDEO_REPOSITORY, METADATA_LOG],
    },
    {
      provide: ManageVideos,
      useFactory: (videos: VideoRepository, clock: Clock) =>
        new ManageVideos(videos, clock),
      inject: [VIDEO_REPOSITORY, CLOCK],
    },
    {
      provide: GetEnglishWeek,
      useFactory: (
        series: SeriesRepository,
        videos: VideoRepository,
        goals: GoalsRepository,
        clock: Clock,
      ) => new GetEnglishWeek(series, videos, goals, clock),
      inject: [SERIES_REPOSITORY, VIDEO_REPOSITORY, GOALS_REPOSITORY, CLOCK],
    },
    {
      provide: GetCover,
      useFactory: (covers: CoverRepository) => new GetCover(covers),
      inject: [COVER_REPOSITORY],
    },
  ],
})
export class LearningModule {}
