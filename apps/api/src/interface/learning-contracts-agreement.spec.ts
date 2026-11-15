import {
  BOOK_PAGE_COUNT_MAX,
  CATALOG_SEARCH_MIN_LENGTH,
  FIRST_VIEWING_LANGUAGES as CONTRACT_FIRST_VIEWING_LANGUAGES,
  LEARNING_LANGUAGES as CONTRACT_LEARNING_LANGUAGES,
  LEARNING_STATUSES as CONTRACT_LEARNING_STATUSES,
  COVER_UPLOAD_MAX_BYTES,
  COVER_UPLOAD_MEDIA_TYPES,
  LOG_DAY_START_HOUR,
  LOOKUP_SENSES_MAX,
  PARTS_OF_SPEECH as CONTRACT_PARTS_OF_SPEECH,
  PHONETIC_MAX_LENGTH as CONTRACT_PHONETIC_MAX_LENGTH,
  PRONUNCIATION_SOURCE_MAX_LENGTH,
  PRONUNCIATION_SOURCE_PREFIX,
  SENSE_DEFINITION_MAX_LENGTH,
  SENSE_EXAMPLE_MAX_LENGTH,
  SENSE_SOURCES as CONTRACT_SENSE_SOURCES,
  SENSE_TRANSLATION_MAX_LENGTH,
  TRANSLATION_OUTCOMES as CONTRACT_TRANSLATION_OUTCOMES,
  VOCABULARY_SORTS as CONTRACT_VOCABULARY_SORTS,
  WORD_SOURCE_URL_MAX_LENGTH,
  SUBTITLE_CHOICES as CONTRACT_SUBTITLE_CHOICES,
  bookSearchResultSchema,
  bookVocabularySchema,
  seriesVocabularySchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { catalogFixture } from "../../test/fake-catalog-server.js";
import type { BookRecord } from "../application/learning/book-repository.js";
import { CatalogUnavailableError } from "../application/learning/catalogs.js";
import { TRANSLATION_OUTCOMES } from "../application/learning/dictionary.js";
import type { SeriesRecord } from "../application/learning/series-repository.js";
import { unsafeCalendarDate } from "../domain/calendar/calendar-date.js";
import { ENTRY_DAY_START_HOUR } from "../domain/calendar/entry-date.js";
import {
  FIRST_VIEWING_LANGUAGES,
  LEARNING_LANGUAGES,
  LEARNING_STATUSES,
  SUBTITLE_CHOICES,
} from "../domain/learning/learning-values.js";
import {
  COVER_FILE_MAX_BYTES,
  COVER_MEDIA_TYPES,
} from "../domain/learning/cover-file.js";
import { VOCABULARY_SORTS } from "../domain/learning/vocabulary-list.js";
import {
  PARTS_OF_SPEECH,
  SENSE_SOURCES,
  type SightingPlace,
  type Word,
} from "../domain/learning/vocabulary.js";
import { toBookResult } from "../infrastructure/catalogs/open-library-mapping.js";
import { DEEPL_TRANSLATION_MAX_LENGTH } from "../infrastructure/dictionary/deepl-translator.js";
import {
  DEFINITION_MAX_LENGTH,
  EXAMPLE_MAX_LENGTH,
  PHONETIC_MAX_LENGTH,
  SENSES_MAX,
  SOURCE_URL_MAX_LENGTH,
  TRANSLATION_MAX_LENGTH,
} from "../infrastructure/dictionary/free-dictionary-mapping.js";
import {
  PHONETIC_MAX_LENGTH as RECORDING_PHONETIC_MAX_LENGTH,
  PRONUNCIATION_ADDRESS_MAX_LENGTH,
  PRONUNCIATION_ADDRESS_PREFIX,
} from "../infrastructure/dictionary/kaikki-client.js";
import { MY_MEMORY_TRANSLATION_MAX_LENGTH } from "../infrastructure/dictionary/my-memory-translator.js";
import { PREFIX_MIN_LENGTH } from "../infrastructure/catalogs/search-text.js";
import { UPLOAD_BODY_MAX_BYTES } from "./configure-app.js";
import {
  toBookVocabulary,
  toSeriesVocabulary,
} from "./learning/place-vocabulary-response.js";
import {
  CATALOG_UNAVAILABLE_MESSAGE,
  DICTIONARY_UNAVAILABLE_MESSAGE,
  toApiErrorAnswer,
} from "./validation/api-exception.filter.js";

describe("learning contracts and the API", () => {
  it("name the same statuses, languages and subtitle choices", () => {
    expect(LEARNING_STATUSES).toEqual(CONTRACT_LEARNING_STATUSES);
    expect(LEARNING_LANGUAGES).toEqual(CONTRACT_LEARNING_LANGUAGES);
    expect(SUBTITLE_CHOICES).toEqual(CONTRACT_SUBTITLE_CHOICES);
  });

  it("start a first viewing with the same languages", () => {
    expect(FIRST_VIEWING_LANGUAGES).toEqual(CONTRACT_FIRST_VIEWING_LANGUAGES);
  });

  it("start the log day at the same hour", () => {
    expect(ENTRY_DAY_START_HOUR).toBe(LOG_DAY_START_HOUR);
  });

  it("accept every recorded book result once it is marked as added or not", () => {
    const recorded = catalogFixture("open-library-search-etranger") as {
      docs: Record<string, unknown>[];
    };
    for (const work of recorded.docs) {
      const result = toBookResult(work);
      expect(
        bookSearchResultSchema.safeParse({ ...result, added: false }).success,
      ).toBe(true);
    }
    expect(BOOK_PAGE_COUNT_MAX).toBe(20_000);
  });

  it("search from two characters and send prefixes from three", () => {
    expect(CATALOG_SEARCH_MIN_LENGTH).toBe(2);
    expect(PREFIX_MIN_LENGTH).toBe(3);
  });
});

describe("an unavailable catalog", () => {
  it("is answered with 503 and a message that names no service detail", () => {
    const answer = toApiErrorAnswer(
      new CatalogUnavailableError(
        "open_library",
        "rate_limited",
        "Open Library answered 429 to the book search request",
      ),
    );

    expect(answer).toEqual({
      status: 503,
      body: {
        error: {
          code: "catalog_unavailable",
          message: CATALOG_UNAVAILABLE_MESSAGE,
          issues: [],
        },
      },
    });
  });
});

describe("vocabulary contracts and the API", () => {
  it("name the same parts of speech, sense sources, sorts and translation outcomes", () => {
    expect(PARTS_OF_SPEECH).toEqual(CONTRACT_PARTS_OF_SPEECH);
    expect(SENSE_SOURCES).toEqual(CONTRACT_SENSE_SOURCES);
    expect(VOCABULARY_SORTS).toEqual(CONTRACT_VOCABULARY_SORTS);
    expect(TRANSLATION_OUTCOMES).toEqual(CONTRACT_TRANSLATION_OUTCOMES);
  });

  it("cut what the services send to the lengths a lookup may carry", () => {
    expect(SENSES_MAX).toBe(LOOKUP_SENSES_MAX);
    expect(DEFINITION_MAX_LENGTH).toBe(SENSE_DEFINITION_MAX_LENGTH);
    expect(EXAMPLE_MAX_LENGTH).toBe(SENSE_EXAMPLE_MAX_LENGTH);
    expect(TRANSLATION_MAX_LENGTH).toBe(SENSE_TRANSLATION_MAX_LENGTH);
    expect(MY_MEMORY_TRANSLATION_MAX_LENGTH).toBe(SENSE_TRANSLATION_MAX_LENGTH);
    expect(DEEPL_TRANSLATION_MAX_LENGTH).toBe(SENSE_TRANSLATION_MAX_LENGTH);
    expect(PHONETIC_MAX_LENGTH).toBe(CONTRACT_PHONETIC_MAX_LENGTH);
    expect(RECORDING_PHONETIC_MAX_LENGTH).toBe(CONTRACT_PHONETIC_MAX_LENGTH);
    expect(SOURCE_URL_MAX_LENGTH).toBe(WORD_SOURCE_URL_MAX_LENGTH);
  });

  it("take pronunciations from the same place", () => {
    expect(PRONUNCIATION_ADDRESS_PREFIX).toBe(PRONUNCIATION_SOURCE_PREFIX);
    expect(PRONUNCIATION_ADDRESS_MAX_LENGTH).toBe(
      PRONUNCIATION_SOURCE_MAX_LENGTH,
    );
  });
});

describe("place vocabulary contracts and the API", () => {
  const DAY = unsafeCalendarDate(2026, 11, 14);
  const SERIES: SeriesRecord = {
    id: 1,
    tvmazeId: 526,
    name: "The Office",
    premiered: null,
    ended: null,
    network: null,
    tvmazeUrl: null,
    status: "in_progress",
    coverId: 4,
    refreshedAt: new Date("2026-11-14T10:00:00Z"),
    episodes: [
      { id: 10, season: 0, number: 1, title: "", airDate: null },
      { id: 11, season: 1, number: 1, title: "Pilot", airDate: null },
    ],
    viewings: [
      {
        id: 1,
        episodeId: 11,
        day: DAY,
        audioLanguage: "english",
        subtitles: "none",
      },
    ],
  };
  const BOOK: BookRecord = {
    id: 2,
    title: "Bird Box",
    authors: ["Josh Malerman"],
    language: "english",
    pageCount: null,
    status: "in_progress",
    finishedOn: null,
    openLibraryWorkKey: null,
    openLibraryEditionKey: null,
    coverId: null,
    marks: [],
  };
  const PILOT: SightingPlace = {
    kind: "episode",
    seriesId: 1,
    seriesName: "The Office",
    episodeId: 11,
    season: 1,
    number: 1,
    title: "Pilot",
  };
  const IN_BOOK: SightingPlace = {
    kind: "book",
    bookId: 2,
    title: "Bird Box",
    page: null,
  };

  function wordsWithEveryPartOfSpeech(place: SightingPlace): readonly Word[] {
    return PARTS_OF_SPEECH.map((partOfSpeech, index) => ({
      id: index + 1,
      term: `term ${partOfSpeech}`,
      phonetic: null,
      audioId: index === 0 ? 9 : null,
      sourceUrl: null,
      senses: [
        {
          id: index + 100,
          partOfSpeech,
          definition: null,
          translation: index % 2 === 0 ? "traduction" : null,
          example: null,
          ownNote: "note",
          source: "own",
          sightings: [
            {
              id: index + 200,
              place,
              day: DAY,
              line: null,
              contextNote: null,
            },
          ],
        },
      ],
    }));
  }

  it("carry every part of speech of the domain in the vocabulary of a series", () => {
    const vocabulary = toSeriesVocabulary(
      SERIES,
      wordsWithEveryPartOfSpeech(PILOT),
    );

    expect(seriesVocabularySchema.safeParse(vocabulary).success).toBe(true);
    expect(vocabulary.latestViewingSeason).toBe(1);
    expect(vocabulary.coverUrl).toBe("/api/learning/covers/4");
    expect(vocabulary.seasons.map((season) => season.number)).toEqual([0, 1]);
    expect(
      vocabulary.seasons[1]?.episodes[0]?.entries.map(
        (entry) => entry.sense.partOfSpeech,
      ),
    ).toEqual(CONTRACT_PARTS_OF_SPEECH);
    expect(vocabulary.seasons[1]?.episodes[0]?.entries[0]?.word.audioUrl).toBe(
      "/api/learning/pronunciations/9",
    );
  });

  it("carry every part of speech of the domain in the vocabulary of a book", () => {
    const vocabulary = toBookVocabulary(
      BOOK,
      wordsWithEveryPartOfSpeech(IN_BOOK),
    );

    expect(bookVocabularySchema.safeParse(vocabulary).success).toBe(true);
    expect(vocabulary.totals).toEqual({
      words: PARTS_OF_SPEECH.length,
      sightings: PARTS_OF_SPEECH.length,
    });
    expect(vocabulary.entries.map((entry) => entry.page)).toEqual(
      PARTS_OF_SPEECH.map(() => null),
    );
  });
});

describe("an uploaded cover", () => {
  it("has the same limit and kinds in the contracts and in the API", () => {
    expect(COVER_FILE_MAX_BYTES).toBe(COVER_UPLOAD_MAX_BYTES);
    expect(COVER_MEDIA_TYPES).toEqual(COVER_UPLOAD_MEDIA_TYPES);
    expect(UPLOAD_BODY_MAX_BYTES).toBeGreaterThan(COVER_UPLOAD_MAX_BYTES);
  });
});

describe("an unavailable dictionary", () => {
  it("is answered with 503 and its own code, whatever the service that failed", () => {
    for (const service of [
      "free_dictionary",
      "kaikki",
      "my_memory",
      "deepl",
    ] as const) {
      expect(
        toApiErrorAnswer(
          new CatalogUnavailableError(
            service,
            "unreachable",
            "The dictionary could not be reached",
          ),
        ),
      ).toEqual({
        status: 503,
        body: {
          error: {
            code: "dictionary_unavailable",
            message: DICTIONARY_UNAVAILABLE_MESSAGE,
            issues: [],
          },
        },
      });
    }
  });
});
