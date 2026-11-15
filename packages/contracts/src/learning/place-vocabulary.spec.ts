import { describe, expect, it } from "vitest";
import {
  bookVocabularySchema,
  seriesVocabularySchema,
  vocabularyEntrySchema,
} from "./place-vocabulary.js";
import { seriesListResponseSchema } from "./series.js";

const WORK_OUT_ENTRY = {
  sightingId: 12,
  day: "2026-11-14",
  line: "I'm working out today",
  contextNote: "Dwight in the gym of the office park",
  word: {
    id: 5,
    term: "work out",
    phonetic: "/ˌwɝk ˈaʊt/",
    audioUrl: "/api/learning/pronunciations/2",
  },
  sense: {
    id: 9,
    partOfSpeech: "verb",
    translation: "s'entraîner",
    ownNote: "à la salle",
  },
};

const BARE_ENTRY = {
  sightingId: 13,
  day: "2026-11-13",
  line: null,
  contextNote: null,
  word: { id: 6, term: "bummer", phonetic: null, audioUrl: null },
  sense: {
    id: 10,
    partOfSpeech: "noun",
    translation: null,
    ownNote: "Une déception, dit à voix basse",
  },
};

describe("a vocabulary entry", () => {
  it("ties a sighting to its word and to the sense met there", () => {
    expect(vocabularyEntrySchema.parse(WORK_OUT_ENTRY)).toEqual(WORK_OUT_ENTRY);
    expect(vocabularyEntrySchema.parse(BARE_ENTRY)).toEqual(BARE_ENTRY);
  });

  it("refuses an unknown part of speech and an empty line", () => {
    expect(
      vocabularyEntrySchema.safeParse({
        ...WORK_OUT_ENTRY,
        sense: { ...WORK_OUT_ENTRY.sense, partOfSpeech: "gerund" },
      }).success,
    ).toBe(false);
    expect(
      vocabularyEntrySchema.safeParse({ ...WORK_OUT_ENTRY, line: "" }).success,
    ).toBe(false);
  });
});

describe("the vocabulary of a series", () => {
  const vocabulary = {
    seriesId: 1,
    name: "The Office",
    coverUrl: "/api/learning/covers/1",
    totals: { words: 2, sightings: 2, episodes: 1 },
    latestViewingSeason: 3,
    seasons: [
      {
        number: 0,
        wordCount: 0,
        episodes: [{ id: 90, number: 1, title: "", wordCount: 0, entries: [] }],
      },
      {
        number: 3,
        wordCount: 2,
        episodes: [
          {
            id: 41,
            number: 13,
            title: "Traveling Salesmen",
            wordCount: 2,
            entries: [BARE_ENTRY, WORK_OUT_ENTRY],
          },
        ],
      },
    ],
  };

  it("groups the entries by season and episode, with the totals", () => {
    expect(seriesVocabularySchema.parse(vocabulary)).toEqual(vocabulary);
  });

  it("may have no viewing and no poster", () => {
    const parsed = seriesVocabularySchema.safeParse({
      ...vocabulary,
      coverUrl: null,
      latestViewingSeason: null,
    });

    expect(parsed.success).toBe(true);
  });

  it("refuses a negative count and a page on an episode entry", () => {
    expect(
      seriesVocabularySchema.safeParse({
        ...vocabulary,
        totals: { words: -1, sightings: 2, episodes: 1 },
      }).success,
    ).toBe(false);
    expect(
      seriesVocabularySchema.safeParse({
        ...vocabulary,
        seasons: [
          {
            number: 3,
            wordCount: 1,
            episodes: [
              {
                id: 41,
                number: 13,
                title: "Traveling Salesmen",
                wordCount: 1,
                entries: [{ ...WORK_OUT_ENTRY, page: 12 }],
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("the vocabulary of a book", () => {
  const vocabulary = {
    bookId: 2,
    title: "Bird Box",
    authors: ["Josh Malerman"],
    coverUrl: null,
    totals: { words: 2, sightings: 2 },
    entries: [
      { ...WORK_OUT_ENTRY, page: 54 },
      { ...BARE_ENTRY, page: null },
    ],
  };

  it("lists the entries with their page, or none", () => {
    expect(bookVocabularySchema.parse(vocabulary)).toEqual(vocabulary);
  });

  it("refuses an entry without its page field and a page below one", () => {
    expect(
      bookVocabularySchema.safeParse({
        ...vocabulary,
        entries: [WORK_OUT_ENTRY],
      }).success,
    ).toBe(false);
    expect(
      bookVocabularySchema.safeParse({
        ...vocabulary,
        entries: [{ ...WORK_OUT_ENTRY, page: 0 }],
      }).success,
    ).toBe(false);
  });
});

describe("a series of the library", () => {
  const summary = {
    id: 1,
    name: "The Office",
    premieredYear: 2005,
    endedYear: 2013,
    network: "NBC",
    status: "in_progress",
    coverUrl: null,
    progress: {
      episodeCount: 201,
      watchedEpisodes: 0,
      viewingCount: 0,
      latest: null,
      next: null,
    },
  };

  it("carries the number of words met in it", () => {
    expect(
      seriesListResponseSchema.parse({
        series: [{ ...summary, wordCount: 34 }],
      }).series[0]?.wordCount,
    ).toBe(34);
    expect(
      seriesListResponseSchema.safeParse({ series: [summary] }).success,
    ).toBe(false);
  });
});
