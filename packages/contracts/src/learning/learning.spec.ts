import { describe, expect, it } from "vitest";
import { apiErrorCodeSchema } from "../common/error.js";
import {
  addBookInputSchema,
  bookDetailSchema,
  bookSearchQuerySchema,
  bookUpdateInputSchema,
  readingProgressInputSchema,
  readingProgressPathSchema,
} from "./books.js";
import { learningDayResponseSchema } from "./learning-day.js";
import {
  nextViewingInputSchema,
  seriesDetailSchema,
  seriesSearchQuerySchema,
  seriesSearchResponseSchema,
  viewingInputSchema,
  viewingUpdateInputSchema,
} from "./series.js";
import {
  FIRST_VIEWING_LANGUAGES,
  LEARNING_LANGUAGES,
  LEARNING_STATUSES,
  SUBTITLE_CHOICES,
} from "./shared.js";

const PROGRESS = {
  episodeCount: 201,
  watchedEpisodes: 112,
  viewingCount: 214,
  latest: { season: 3, number: 12, seasonEpisodeCount: 26 },
  next: { episodeId: 41, season: 3, number: 13, title: "The Return" },
};

const SERIES_DETAIL = {
  id: 1,
  name: "The Office",
  premieredYear: 2005,
  endedYear: 2013,
  network: "NBC",
  status: "in_progress",
  coverUrl: "/api/learning/covers/1",
  progress: PROGRESS,
  wordCount: 1,
  tvmazeUrl: "https://www.tvmaze.com/shows/526/the-office",
  refreshedAt: "2026-11-14T10:00:00.000Z",
  seasons: [
    {
      number: 1,
      wordCount: 1,
      episodes: [
        {
          id: 1,
          number: 1,
          title: "Pilot",
          airDate: "2005-03-24",
          viewingCount: 2,
          words: [{ wordId: 5, term: "awkward", meaning: "gênant" }],
        },
      ],
    },
  ],
  viewings: [
    {
      id: 7,
      episodeId: 1,
      season: 1,
      number: 1,
      title: "Pilot",
      day: "2026-11-13",
      audioLanguage: "english",
      subtitles: "none",
    },
  ],
  viewingDefaults: { audioLanguage: "english", subtitles: "none" },
  sightingCount: 1,
};

const BOOK_DETAIL = {
  id: 3,
  title: "L'étranger",
  authors: ["Albert Camus"],
  language: "french",
  pageCount: 194,
  status: "in_progress",
  coverUrl: null,
  currentPage: 142,
  startedOn: "2026-11-01",
  finishedOn: null,
  openLibraryUrl: "https://openlibrary.org/works/OL1230613W",
  progress: [{ day: "2026-11-13", page: 142, pagesRead: 30 }],
  words: [{ wordId: 6, term: "absurde", meaning: null, page: 54 }],
  sightingCount: 1,
};

describe("learning values", () => {
  it("names the four statuses, the two languages and the three subtitle choices", () => {
    expect(LEARNING_STATUSES).toEqual([
      "want",
      "in_progress",
      "finished",
      "dropped",
    ]);
    expect(LEARNING_LANGUAGES).toEqual(["english", "french"]);
    expect(SUBTITLE_CHOICES).toEqual(["english", "french", "none"]);
  });

  it("starts a first viewing in English with English subtitles", () => {
    expect(FIRST_VIEWING_LANGUAGES).toEqual({
      audioLanguage: "english",
      subtitles: "english",
    });
  });

  it("knows the error code of an unavailable catalog", () => {
    expect(apiErrorCodeSchema.parse("catalog_unavailable")).toBe(
      "catalog_unavailable",
    );
  });
});

describe("series contracts", () => {
  it("trims the searched text and refuses one that is too short or too long", () => {
    expect(seriesSearchQuerySchema.parse({ q: "  the office " })).toEqual({
      q: "the office",
    });
    expect(seriesSearchQuerySchema.safeParse({ q: "t" }).success).toBe(false);
    expect(
      seriesSearchQuerySchema.safeParse({ q: "x".repeat(81) }).success,
    ).toBe(false);
  });

  it("accepts a search result without years or network", () => {
    const response = {
      results: [
        {
          tvmazeId: 526,
          name: "The Office",
          premieredYear: null,
          endedYear: null,
          network: null,
          added: false,
        },
      ],
    };
    expect(seriesSearchResponseSchema.parse(response)).toEqual(response);
  });

  it("accepts a series with its seasons, viewings and defaults", () => {
    expect(seriesDetailSchema.parse(SERIES_DETAIL)).toEqual(SERIES_DETAIL);
  });

  it("accepts a series that was never watched", () => {
    const unwatched = {
      ...SERIES_DETAIL,
      progress: { ...PROGRESS, latest: null, viewingCount: 0 },
      viewings: [],
    };
    expect(seriesDetailSchema.safeParse(unwatched).success).toBe(true);
  });

  it("lets a viewing leave its day and languages to the defaults", () => {
    expect(viewingInputSchema.parse({ episodeId: 4 })).toEqual({
      episodeId: 4,
    });
    expect(nextViewingInputSchema.parse({})).toEqual({});
  });

  it("refuses a viewing with an unknown language or subtitle choice", () => {
    expect(
      nextViewingInputSchema.safeParse({ audioLanguage: "german" }).success,
    ).toBe(false);
    expect(
      viewingUpdateInputSchema.safeParse({
        episodeId: 4,
        day: "2026-11-13",
        audioLanguage: "english",
        subtitles: "spanish",
      }).success,
    ).toBe(false);
  });

  it("needs every field to edit a viewing", () => {
    expect(
      viewingUpdateInputSchema.safeParse({ episodeId: 4, day: "2026-11-13" })
        .success,
    ).toBe(false);
  });
});

describe("book contracts", () => {
  it("needs a language to search", () => {
    expect(bookSearchQuerySchema.safeParse({ q: "camus" }).success).toBe(false);
    expect(
      bookSearchQuerySchema.safeParse({ q: "camus", language: "french" })
        .success,
    ).toBe(true);
  });

  it("accepts a book entered by hand without a page count", () => {
    const manual = {
      source: "manual",
      title: "Veiller sur elle",
      authors: ["Jean-Baptiste Andrea"],
      language: "french",
      pageCount: null,
    };
    expect(addBookInputSchema.parse(manual)).toEqual(manual);
  });

  it("accepts a book of the catalog with its keys and cover", () => {
    const fromCatalog = {
      source: "open_library",
      workKey: "OL1230613W",
      editionKey: "OL58707091M",
      coverId: 15152916,
      title: "L’étranger",
      authors: ["Albert Camus"],
      language: "french",
      pageCount: 194,
    };
    expect(addBookInputSchema.parse(fromCatalog)).toEqual(fromCatalog);
  });

  it("refuses a book without a title, with an unknown source or a malformed key", () => {
    const manual = {
      source: "manual",
      title: "   ",
      authors: [],
      language: "french",
      pageCount: null,
    };
    expect(addBookInputSchema.safeParse(manual).success).toBe(false);
    expect(
      addBookInputSchema.safeParse({ ...manual, title: "A", source: "shop" })
        .success,
    ).toBe(false);
    expect(
      addBookInputSchema.safeParse({
        ...manual,
        title: "A",
        source: "open_library",
        workKey: "/works/OL1W",
        editionKey: null,
        coverId: null,
      }).success,
    ).toBe(false);
  });

  it("accepts a book with its derived progress", () => {
    expect(bookDetailSchema.parse(BOOK_DETAIL)).toEqual(BOOK_DETAIL);
  });

  it("lets an update carry the day on which the book was finished", () => {
    const update = {
      title: "L'étranger",
      authors: ["Albert Camus"],
      language: "french",
      pageCount: 194,
      status: "finished",
      day: "2026-11-14",
    };
    expect(bookUpdateInputSchema.parse(update)).toEqual(update);
  });

  it("refuses a page below one, a fraction, and a path that is not a book and a day", () => {
    expect(readingProgressInputSchema.safeParse({ page: 0 }).success).toBe(
      false,
    );
    expect(readingProgressInputSchema.safeParse({ page: 12.5 }).success).toBe(
      false,
    );
    expect(
      readingProgressPathSchema.safeParse({ id: "3", date: "2026-11-13" })
        .success,
    ).toBe(true);
    expect(
      readingProgressPathSchema.safeParse({ id: "x", date: "2026-11-13" })
        .success,
    ).toBe(false);
  });
});

describe("learning day contract", () => {
  it("accepts a day with viewings, reading, totals and the quick actions", () => {
    const day = {
      date: "2026-11-13",
      viewings: [
        {
          ...SERIES_DETAIL.viewings[0],
          seriesId: 1,
          seriesName: "The Office",
          wordCount: 2,
        },
      ],
      reading: [{ bookId: 3, title: "L'étranger", page: 142, pagesRead: 30 }],
      totals: {
        episodes: 1,
        episodesByAudio: { english: 1, french: 0 },
        pagesRead: 30,
      },
      watching: [
        {
          seriesId: 1,
          name: "The Office",
          next: PROGRESS.next,
          defaults: SERIES_DETAIL.viewingDefaults,
        },
      ],
      books: [
        {
          bookId: 3,
          title: "L'étranger",
          pageCount: 194,
          pageOnDay: 142,
          pageBefore: 112,
        },
      ],
    };
    expect(learningDayResponseSchema.parse(day)).toEqual(day);
  });

  it("accepts an empty day", () => {
    expect(
      learningDayResponseSchema.safeParse({
        date: "2026-11-13",
        viewings: [],
        reading: [],
        totals: {
          episodes: 0,
          episodesByAudio: { english: 0, french: 0 },
          pagesRead: 0,
        },
        watching: [],
        books: [],
      }).success,
    ).toBe(true);
  });
});
