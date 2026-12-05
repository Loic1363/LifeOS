import { describe, expect, it } from "vitest";
import { apiErrorCodeSchema } from "../common/error.js";
import {
  COVER_UPLOAD_LONGEST_SIDE_PX,
  COVER_UPLOAD_MAX_BYTES,
  COVER_UPLOAD_MEDIA_TYPES,
} from "./books.js";
import {
  LOOKUP_SENSES_MAX,
  PARTS_OF_SPEECH,
  SENSE_SOURCES,
  TRANSLATION_OUTCOMES,
  VOCABULARY_SORTS,
  VOCABULARY_TERM_MAX_LENGTH,
  newSenseInputSchema,
  newWordInputSchema,
  senseUpdateInputSchema,
  sightingInputSchema,
  sightingUpdateInputSchema,
  vocabularyLookupQuerySchema,
  vocabularyLookupResponseSchema,
  wordDetailSchema,
  wordListQuerySchema,
  wordListResponseSchema,
  wordMatchResponseSchema,
} from "./vocabulary.js";

const EXERCISE_SENSE = {
  partOfSpeech: "verb",
  definition: "(intransitive) To exercise, especially by lifting weights.",
  translation: "s'entraîner",
  example: "Wow, you're looking good! Do you work out?",
  ownNote: null,
  source: "dictionary",
};

const EPISODE_SIGHTING = {
  place: { kind: "episode", episodeId: 41 },
  line: "I'm working out today",
  contextNote: "Dwight in the gym of the office park",
};

const PRONUNCIATION =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ec/work_out.wav/work_out.wav.mp3";

const WORD_DETAIL = {
  id: 5,
  term: "work out",
  phonetic: "/ˌwɝk ˈaʊt/",
  audioUrl: "/api/learning/pronunciations/2",
  sourceUrl: "https://en.wiktionary.org/wiki/work out",
  sightingCount: 2,
  senses: [
    {
      id: 9,
      partOfSpeech: "verb",
      definition: "(intransitive) To exercise, especially by lifting weights.",
      translation: "s'entraîner",
      example: null,
      source: "dictionary",
      ownNote: null,
      sightings: [
        {
          id: 12,
          place: {
            kind: "episode",
            seriesId: 1,
            seriesName: "The Office",
            episodeId: 41,
            season: 3,
            number: 13,
            title: "Traveling Salesmen",
          },
          day: "2026-11-14",
          line: "I'm working out today",
          contextNote: null,
        },
        {
          id: 13,
          place: { kind: "book", bookId: 2, title: "Bird Box", page: 54 },
          day: "2026-11-13",
          line: null,
          contextNote: "Malorie on the river",
        },
      ],
    },
  ],
};

describe("vocabulary values", () => {
  it("list the parts of speech, sources, outcomes and sorts", () => {
    expect(PARTS_OF_SPEECH).toEqual([
      "noun",
      "verb",
      "adjective",
      "adverb",
      "pronoun",
      "preposition",
      "conjunction",
      "determiner",
      "interjection",
      "phrase",
      "other",
    ]);
    expect(SENSE_SOURCES).toEqual(["dictionary", "own"]);
    expect(TRANSLATION_OUTCOMES).toEqual([
      "complete",
      "allowance_used_up",
      "unavailable",
    ]);
    expect(VOCABULARY_SORTS).toEqual(["recent", "alphabetical", "most_met"]);
  });

  it("name the error of an unreachable dictionary", () => {
    expect(apiErrorCodeSchema.safeParse("dictionary_unavailable").success).toBe(
      true,
    );
  });
});

describe("a dictionary lookup", () => {
  it("trims the term and refuses an empty or oversized one", () => {
    expect(vocabularyLookupQuerySchema.parse({ term: "  work out " })).toEqual({
      term: "work out",
    });
    expect(vocabularyLookupQuerySchema.safeParse({ term: "  " }).success).toBe(
      false,
    );
    expect(
      vocabularyLookupQuerySchema.safeParse({
        term: "a".repeat(VOCABULARY_TERM_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it("carries senses with or without a French translation", () => {
    const response = {
      term: "working out",
      headword: "work out",
      found: true,
      phonetic: "/ˌwɝk ˈaʊt/",
      pronunciationSource: PRONUNCIATION,
      sourceUrl: "https://en.wiktionary.org/wiki/work out",
      termTranslation: null,
      translation: "allowance_used_up",
      senses: [
        {
          partOfSpeech: "verb",
          definition: "To exercise, especially by lifting weights.",
          translation: "s'entraîner",
          translationOrigin: "dictionary",
          example: "Do you work out?",
        },
        {
          partOfSpeech: "verb",
          definition: "To succeed; to result in a satisfactory situation.",
          translation: null,
          translationOrigin: null,
          example: null,
        },
      ],
    };

    expect(vocabularyLookupResponseSchema.parse(response)).toEqual(response);
  });

  it("answers a term without entry with a suggestion alone", () => {
    const parsed = vocabularyLookupResponseSchema.safeParse({
      term: "pull a prank",
      headword: "pull a prank",
      found: false,
      phonetic: null,
      pronunciationSource: null,
      sourceUrl: null,
      termTranslation: "faire une farce",
      translation: "complete",
      senses: [],
    });

    expect(parsed.success).toBe(true);
  });

  it("refuses a pronunciation outside Wikimedia Commons and too many senses", () => {
    const base = {
      term: "awkward",
      headword: "awkward",
      found: true,
      phonetic: null,
      sourceUrl: null,
      termTranslation: null,
      translation: "complete",
    };
    const sense = {
      partOfSpeech: "adjective",
      definition: "Not easily managed; embarrassing.",
      translation: "embarrassant",
      translationOrigin: "dictionary",
      example: null,
    };

    expect(
      vocabularyLookupResponseSchema.safeParse({
        ...base,
        pronunciationSource: "https://example.org/awkward.mp3",
        senses: [sense],
      }).success,
    ).toBe(false);
    expect(
      vocabularyLookupResponseSchema.safeParse({
        ...base,
        pronunciationSource: null,
        senses: Array.from({ length: LOOKUP_SENSES_MAX + 1 }, () => sense),
      }).success,
    ).toBe(false);
  });
});

describe("a new word", () => {
  it("holds a term, a chosen sense and where it was met", () => {
    const input = {
      term: "work out",
      phonetic: "/ˌwɝk ˈaʊt/",
      pronunciationSource: PRONUNCIATION,
      sourceUrl: "https://en.wiktionary.org/wiki/work out",
      sense: EXERCISE_SENSE,
      sighting: EPISODE_SIGHTING,
    };

    expect(newWordInputSchema.parse(input)).toEqual(input);
  });

  it("accepts an own sense without a definition", () => {
    const parsed = newWordInputSchema.safeParse({
      term: "that's what she said",
      phonetic: null,
      pronunciationSource: null,
      sourceUrl: null,
      sense: {
        partOfSpeech: "phrase",
        definition: null,
        translation: "c'est ce qu'elle a dit",
        example: null,
        ownNote: "Michael's joke after any innocent sentence",
        source: "own",
      },
      sighting: {
        place: { kind: "book", bookId: 2, page: null },
        day: "2026-11-14",
        line: null,
        contextNote: null,
      },
    });

    expect(parsed.success).toBe(true);
  });

  it("refuses an unknown part of speech, an unknown place and a page below one", () => {
    expect(
      newSenseInputSchema.safeParse({
        sense: { ...EXERCISE_SENSE, partOfSpeech: "gerund" },
        sighting: EPISODE_SIGHTING,
      }).success,
    ).toBe(false);
    expect(
      sightingInputSchema.safeParse({
        ...EPISODE_SIGHTING,
        place: { kind: "film", filmId: 1 },
      }).success,
    ).toBe(false);
    expect(
      sightingInputSchema.safeParse({
        ...EPISODE_SIGHTING,
        place: { kind: "book", bookId: 2, page: 0 },
      }).success,
    ).toBe(false);
  });

  it("accepts the edit of a sighting: day, line, context note and page", () => {
    const edit = {
      day: "2026-11-12",
      line: "  I worked out yesterday  ",
      contextNote: null,
      page: 87,
    };
    expect(sightingUpdateInputSchema.parse(edit)).toEqual({
      ...edit,
      line: "I worked out yesterday",
    });
    expect(
      sightingUpdateInputSchema.parse({ ...edit, page: null }).page,
    ).toBeNull();
  });

  it("refuses a sighting edit that names a place, has no day or a page below one", () => {
    const edit = {
      day: "2026-11-12",
      line: null,
      contextNote: null,
      page: null,
    };
    expect(
      sightingUpdateInputSchema.safeParse({
        ...edit,
        place: { kind: "episode", episodeId: 41 },
      }).success,
    ).toBe(false);
    expect(
      sightingUpdateInputSchema.safeParse({ ...edit, day: undefined }).success,
    ).toBe(false);
    expect(
      sightingUpdateInputSchema.safeParse({ ...edit, page: 0 }).success,
    ).toBe(false);
  });

  it("refuses a pronunciation address outside Wikimedia Commons", () => {
    expect(
      newWordInputSchema.safeParse({
        term: "work out",
        phonetic: null,
        pronunciationSource: "http://127.0.0.1/work-out.mp3",
        sourceUrl: null,
        sense: EXERCISE_SENSE,
        sighting: EPISODE_SIGHTING,
      }).success,
    ).toBe(false);
  });
});

describe("a sense edit", () => {
  it("takes every text of the sense and no source", () => {
    const edit = {
      partOfSpeech: "verb",
      definition: "To turn out well.",
      translation: "bien se passer",
      example: null,
      ownNote: "Said of a plan or a relationship",
    };

    expect(senseUpdateInputSchema.parse(edit)).toEqual(edit);
    expect(
      senseUpdateInputSchema.safeParse({ ...edit, source: "own" }).success,
    ).toBe(false);
  });
});

describe("stored words", () => {
  it("describe a word with its senses and sightings in an episode and a book", () => {
    expect(wordDetailSchema.parse(WORD_DETAIL)).toEqual(WORD_DETAIL);
    expect(wordMatchResponseSchema.parse({ word: null })).toEqual({
      word: null,
    });
  });

  it("list words with their meanings, their latest sighting and the filters", () => {
    const list = {
      wordCount: 1,
      words: [
        {
          id: 5,
          term: "work out",
          phonetic: null,
          meanings: ["s'entraîner", "bien se passer"],
          sightingCount: 3,
          latest: {
            place: WORD_DETAIL.senses[0]?.sightings[0]?.place,
            day: "2026-11-14",
            line: "I'm working out today",
          },
        },
      ],
      filters: {
        series: [
          {
            seriesId: 1,
            name: "The Office",
            seasons: [
              {
                number: 3,
                episodes: [
                  { episodeId: 41, number: 13, title: "Traveling Salesmen" },
                ],
              },
            ],
          },
        ],
        books: [{ bookId: 2, title: "Bird Box" }],
        videos: [{ videoId: 7, title: "Why harbours silt up" }],
      },
    };

    expect(wordListResponseSchema.parse(list)).toEqual(list);
  });

  it("filter by series, season, episode or book and sort three ways", () => {
    expect(
      wordListQuerySchema.parse({
        q: " work ",
        seriesId: "1",
        season: "0",
        episodeId: "41",
        sort: "most_met",
      }),
    ).toEqual({
      q: "work",
      seriesId: "1",
      season: "0",
      episodeId: "41",
      sort: "most_met",
    });
    expect(wordListQuerySchema.parse({})).toEqual({});
    expect(wordListQuerySchema.safeParse({ bookId: "0" }).success).toBe(false);
    expect(wordListQuerySchema.safeParse({ sort: "oldest" }).success).toBe(
      false,
    );
  });
});

describe("an uploaded cover", () => {
  it("is a JPEG, PNG or WebP image of two megabytes at most, shrunk to 1200 pixels", () => {
    expect(COVER_UPLOAD_MEDIA_TYPES).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
    expect(COVER_UPLOAD_MAX_BYTES).toBe(2_000_000);
    expect(COVER_UPLOAD_LONGEST_SIDE_PX).toBe(1200);
  });
});
