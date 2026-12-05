import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  filterOptionsOf,
  sightingsInBook,
  sightingsInSeries,
  sightingsInVideo,
  wordsByEpisode,
  wordsByVideo,
  wordsOfBook,
} from "./vocabulary-places.js";
import {
  matchesFilter,
  meaningsOf,
  selectWords,
  sortWords,
} from "./vocabulary-list.js";
import {
  displayTerm,
  lookupCandidates,
  normalizeTerm,
  sameTerm,
} from "./vocabulary-term.js";
import {
  type BookPlace,
  DEFINITION_REQUIRED_MESSAGE,
  type EpisodePlace,
  MEANING_REQUIRED_MESSAGE,
  type Sense,
  type SenseDetails,
  type Sighting,
  type SightingPlace,
  type VideoPlace,
  type Word,
  PAGE_ONLY_IN_A_BOOK_MESSAGE,
  isLastSense,
  latestSighting,
  meaningOf,
  sightingCount,
  sourceAfterEdit,
  validateSense,
  validateSightingEdit,
} from "./vocabulary.js";

function officeEpisode(
  episodeId: number,
  season: number,
  number: number,
): EpisodePlace {
  return {
    kind: "episode",
    seriesId: 1,
    seriesName: "The Office",
    episodeId,
    season,
    number,
    title: `S${String(season)} E${String(number)}`,
  };
}

const FRIENDS_PILOT: EpisodePlace = {
  kind: "episode",
  seriesId: 2,
  seriesName: "Friends",
  episodeId: 900,
  season: 1,
  number: 1,
  title: "The Pilot",
};

function birdBox(page: number | null): BookPlace {
  return { kind: "book", bookId: 7, title: "Bird Box", page };
}

function sighting(id: number, place: SightingPlace, day: number): Sighting {
  return {
    id,
    place,
    day: unsafeCalendarDate(2026, 11, day),
    line: null,
    contextNote: null,
  };
}

function sense(
  id: number,
  translation: string | null,
  sightings: readonly Sighting[],
  texts: Partial<SenseDetails> = {},
): Sense {
  return {
    id,
    partOfSpeech: "verb",
    definition: "A definition.",
    translation,
    example: null,
    ownNote: null,
    source: "dictionary",
    sightings,
    ...texts,
  };
}

function word(id: number, term: string, senses: readonly Sense[]): Word {
  return { id, term, phonetic: null, audioId: null, sourceUrl: null, senses };
}

const WORK_OUT = word(1, "work out", [
  sense(11, "s'entraîner", [
    sighting(101, officeEpisode(313, 3, 13), 10),
    sighting(102, FRIENDS_PILOT, 12),
  ]),
  sense(12, "bien se passer", [sighting(103, officeEpisode(201, 2, 1), 14)]),
]);
const AWKWARD = word(2, "Awkward", [
  sense(21, "gênant", [sighting(104, officeEpisode(313, 3, 13), 13)]),
]);
const BUMMER = word(3, "bummer", [
  sense(31, null, [sighting(105, birdBox(54), 11)], {
    ownNote: "Une déception, dit à voix basse",
  }),
]);
const NEVERTHELESS = word(4, "nevertheless", [sense(41, "néanmoins", [])]);
const WORDS = [WORK_OUT, AWKWARD, BUMMER, NEVERTHELESS];

function termsOf(words: readonly Word[]): readonly string[] {
  return words.map((entry) => entry.term);
}

describe("a term", () => {
  it("is shown trimmed, with single spaces and straight apostrophes", () => {
    expect(displayTerm("  That’s   what she  said ")).toBe(
      "That's what she said",
    );
    expect(displayTerm("don`t")).toBe("don't");
  });

  it("matches another one whatever the case, the spaces and the apostrophe", () => {
    expect(normalizeTerm(" Work  OUT ")).toBe("work out");
    expect(sameTerm("That’s what she said", "that's what she said")).toBe(true);
    expect(sameTerm("work out", "workout")).toBe(false);
  });

  it("is looked up as typed, in lower case, then without a leading to", () => {
    expect(lookupCandidates("To Pull a Prank")).toEqual([
      "To Pull a Prank",
      "to pull a prank",
      "Pull a Prank",
      "pull a prank",
    ]);
    expect(lookupCandidates("awkward")).toEqual(["awkward"]);
    expect(lookupCandidates("to")).toEqual(["to"]);
    expect(lookupCandidates("   ")).toEqual([]);
  });
});

describe("a sense", () => {
  const dictionarySense: SenseDetails = {
    partOfSpeech: "verb",
    definition: " To exercise. ",
    translation: " s'entraîner ",
    example: "  ",
    ownNote: null,
    source: "dictionary",
  };

  it("is kept with trimmed texts and empty ones as missing", () => {
    expect(validateSense(dictionarySense)).toEqual({
      ok: true,
      value: {
        partOfSpeech: "verb",
        definition: "To exercise.",
        translation: "s'entraîner",
        example: null,
        ownNote: null,
        source: "dictionary",
      },
    });
  });

  it("needs its definition when it comes from the dictionary", () => {
    expect(
      validateSense({ ...dictionarySense, definition: " " }, ["sense"]),
    ).toEqual({
      ok: false,
      issues: [
        { path: ["sense", "definition"], message: DEFINITION_REQUIRED_MESSAGE },
      ],
    });
  });

  it("may have no definition when it is an own sense", () => {
    const validated = validateSense({
      ...dictionarySense,
      definition: null,
      source: "own",
    });

    expect(validated.ok).toBe(true);
  });

  it("needs a French translation or an own note", () => {
    const own: SenseDetails = {
      ...dictionarySense,
      definition: null,
      translation: null,
      source: "own",
    };

    expect(validateSense(own)).toEqual({
      ok: false,
      issues: [{ path: ["translation"], message: MEANING_REQUIRED_MESSAGE }],
    });
    expect(validateSense({ ...own, ownNote: "Dit par Michael" }).ok).toBe(true);
  });

  it("becomes an own sense once its definition or translation is rewritten", () => {
    const stored: SenseDetails = {
      ...dictionarySense,
      definition: "To exercise.",
      translation: "s'entraîner",
      example: null,
    };
    const texts = {
      partOfSpeech: stored.partOfSpeech,
      definition: stored.definition,
      translation: stored.translation,
      example: stored.example,
      ownNote: stored.ownNote,
    };

    expect(sourceAfterEdit(stored, { ...texts, ownNote: "à la salle" })).toBe(
      "dictionary",
    );
    expect(sourceAfterEdit(stored, { ...texts, example: "Do you?" })).toBe(
      "dictionary",
    );
    expect(
      sourceAfterEdit(stored, { ...texts, translation: " s'entraîner " }),
    ).toBe("dictionary");
    expect(
      sourceAfterEdit(stored, { ...texts, translation: "faire du sport" }),
    ).toBe("own");
    expect(sourceAfterEdit(stored, { ...texts, definition: null })).toBe("own");
  });

  it("means its translation, or its own note without one", () => {
    expect(meaningOf(sense(1, "s'entraîner", []))).toBe("s'entraîner");
    expect(
      meaningOf(
        sense(2, null, [], { ownNote: "Une déception, dit à voix basse" }),
      ),
    ).toBe("Une déception, dit à voix basse");
  });
});

describe("a word", () => {
  it("counts its sightings and knows the latest one", () => {
    expect(sightingCount(WORK_OUT)).toBe(3);
    expect(latestSighting(WORK_OUT)?.id).toBe(103);
    expect(sightingCount(NEVERTHELESS)).toBe(0);
    expect(latestSighting(NEVERTHELESS)).toBeNull();
  });

  it("takes the later entry when two sightings share a day", () => {
    const twice = word(9, "twice", [
      sense(91, "deux fois", [
        sighting(1, FRIENDS_PILOT, 12),
        sighting(2, birdBox(null), 12),
      ]),
    ]);

    expect(latestSighting(twice)?.id).toBe(2);
  });

  it("lists its meanings, the most recently met first", () => {
    expect(meaningsOf(WORK_OUT)).toEqual(["bien se passer", "s'entraîner"]);
    expect(meaningsOf(BUMMER)).toEqual(["Une déception, dit à voix basse"]);
  });
});

describe("the last sense of a word", () => {
  it("is the only sense left", () => {
    expect(isLastSense(AWKWARD, 21)).toBe(true);
    expect(isLastSense(NEVERTHELESS, 41)).toBe(true);
  });

  it("is not one of several senses, nor a sense of another word", () => {
    expect(isLastSense(WORK_OUT, 11)).toBe(false);
    expect(isLastSense(WORK_OUT, 12)).toBe(false);
    expect(isLastSense(AWKWARD, 11)).toBe(false);
    expect(isLastSense(word(9, "empty", []), 1)).toBe(false);
  });
});

describe("the edit of a sighting", () => {
  const DAY = unsafeCalendarDate(2026, 11, 2);

  it("cleans the line and the context note", () => {
    expect(
      validateSightingEdit(officeEpisode(313, 3, 13), {
        day: DAY,
        line: "  I worked out  ",
        contextNote: "   ",
        page: null,
      }),
    ).toEqual({
      ok: true,
      value: { day: DAY, line: "I worked out", contextNote: null, page: null },
    });
  });

  it("takes a page for a book, or none", () => {
    const edit = { day: DAY, line: null, contextNote: null };
    expect(validateSightingEdit(birdBox(54), { ...edit, page: 61 })).toEqual({
      ok: true,
      value: { ...edit, page: 61 },
    });
    expect(validateSightingEdit(birdBox(54), { ...edit, page: null }).ok).toBe(
      true,
    );
  });

  it("refuses a page for an episode", () => {
    expect(
      validateSightingEdit(
        FRIENDS_PILOT,
        { day: DAY, line: null, contextNote: null, page: 3 },
        ["sighting"],
      ),
    ).toEqual({
      ok: false,
      issues: [
        { path: ["sighting", "page"], message: PAGE_ONLY_IN_A_BOOK_MESSAGE },
      ],
    });
  });
});

describe("the vocabulary list", () => {
  it("sorts by latest sighting, words never met last", () => {
    expect(termsOf(sortWords(WORDS, "recent"))).toEqual([
      "work out",
      "Awkward",
      "bummer",
      "nevertheless",
    ]);
  });

  it("sorts alphabetically whatever the case", () => {
    expect(termsOf(sortWords(WORDS, "alphabetical"))).toEqual([
      "Awkward",
      "bummer",
      "nevertheless",
      "work out",
    ]);
  });

  it("sorts by number of sightings, then alphabetically", () => {
    expect(termsOf(sortWords(WORDS, "most_met"))).toEqual([
      "work out",
      "Awkward",
      "bummer",
      "nevertheless",
    ]);
  });

  it("filters by series, season, episode or book", () => {
    const select = (filter: Parameters<typeof matchesFilter>[1]) =>
      termsOf(selectWords(WORDS, filter, "alphabetical"));

    expect(select({ seriesId: 1 })).toEqual(["Awkward", "work out"]);
    expect(select({ seriesId: 2 })).toEqual(["work out"]);
    expect(select({ seriesId: 1, season: 2 })).toEqual(["work out"]);
    expect(select({ seriesId: 1, season: 3, episodeId: 313 })).toEqual([
      "Awkward",
      "work out",
    ]);
    expect(select({ seriesId: 2, season: 3 })).toEqual([]);
    expect(select({ bookId: 7 })).toEqual(["bummer"]);
    expect(select({ bookId: 8 })).toEqual([]);
    expect(select({})).toEqual([
      "Awkward",
      "bummer",
      "nevertheless",
      "work out",
    ]);
  });

  it("searches the term, the translations and the own notes without accents or case", () => {
    const search = (text: string) =>
      termsOf(selectWords(WORDS, { text }, "alphabetical"));

    expect(search("WORK")).toEqual(["work out"]);
    expect(search("entrainer")).toEqual(["work out"]);
    expect(search("deception")).toEqual(["bummer"]);
    expect(search("  ")).toHaveLength(4);
    expect(search("zzz")).toEqual([]);
  });

  it("combines a search with a place", () => {
    expect(
      termsOf(selectWords(WORDS, { text: "a", seriesId: 1 }, "alphabetical")),
    ).toEqual(["Awkward", "work out"]);
    expect(
      termsOf(selectWords(WORDS, { text: "gên", seriesId: 2 }, "recent")),
    ).toEqual([]);
  });
});

describe("words of a place", () => {
  it("are listed once per episode, alphabetically, with the meaning met there", () => {
    const byEpisode = wordsByEpisode(WORDS);

    expect(byEpisode.get(313)).toEqual([
      { wordId: 2, term: "Awkward", meaning: "gênant" },
      { wordId: 1, term: "work out", meaning: "s'entraîner" },
    ]);
    expect(byEpisode.get(201)).toEqual([
      { wordId: 1, term: "work out", meaning: "bien se passer" },
    ]);
    expect(byEpisode.has(999)).toBe(false);
  });

  it("are listed for a book in page order, pages unknown last", () => {
    const noted = word(5, "dread", [
      sense(51, "effroi", [sighting(106, birdBox(null), 9)]),
    ]);
    const early = word(6, "blindfold", [
      sense(61, "bandeau", [
        sighting(107, birdBox(12), 9),
        sighting(108, birdBox(80), 10),
      ]),
    ]);

    expect(wordsOfBook([...WORDS, noted, early], 7)).toEqual([
      { wordId: 6, term: "blindfold", meaning: "bandeau", page: 12 },
      {
        wordId: 3,
        term: "bummer",
        meaning: "Une déception, dit à voix basse",
        page: 54,
      },
      { wordId: 5, term: "dread", meaning: "effroi", page: null },
    ]);
    expect(wordsOfBook(WORDS, 8)).toEqual([]);
  });

  it("count the sightings a series or a book would take with it", () => {
    expect(sightingsInSeries(WORDS, 1)).toBe(3);
    expect(sightingsInSeries(WORDS, 2)).toBe(1);
    expect(sightingsInBook(WORDS, 7)).toBe(1);
    expect(sightingsInBook(WORDS, 8)).toBe(0);
  });

  it("give the filters: series with their seasons and episodes, and books", () => {
    expect(filterOptionsOf(WORDS)).toEqual({
      series: [
        {
          seriesId: 2,
          name: "Friends",
          seasons: [
            {
              number: 1,
              episodes: [{ episodeId: 900, number: 1, title: "The Pilot" }],
            },
          ],
        },
        {
          seriesId: 1,
          name: "The Office",
          seasons: [
            {
              number: 2,
              episodes: [{ episodeId: 201, number: 1, title: "S2 E1" }],
            },
            {
              number: 3,
              episodes: [{ episodeId: 313, number: 13, title: "S3 E13" }],
            },
          ],
        },
      ],
      books: [{ bookId: 7, title: "Bird Box" }],
      videos: [],
    });
    expect(filterOptionsOf([NEVERTHELESS])).toEqual({
      series: [],
      books: [],
      videos: [],
    });
  });
});

describe("a word met in a video", () => {
  const HARBOUR_VIDEO: VideoPlace = {
    kind: "video",
    videoId: 5,
    title: "Why harbours silt up",
    channel: "Tidewater Notes",
  };
  const DINGHY_VIDEO: VideoPlace = {
    kind: "video",
    videoId: 6,
    title: "A clinker dinghy",
    channel: "Saltmarsh Workshop",
  };
  const SILT = word(5, "silt", [
    sense(51, "limon", [
      sighting(106, HARBOUR_VIDEO, 15),
      sighting(107, HARBOUR_VIDEO, 16),
    ]),
  ]);
  const DREDGE = word(6, "dredge", [
    sense(61, "draguer", [sighting(108, HARBOUR_VIDEO, 15)]),
    sense(62, "racler", [sighting(109, DINGHY_VIDEO, 17)]),
  ]);
  const EVERY_WORD = [...WORDS, SILT, DREDGE];
  const select = (filter: Parameters<typeof matchesFilter>[1]) =>
    termsOf(selectWords(EVERY_WORD, filter, "alphabetical"));

  it("is found by the filter of its video", () => {
    expect(select({ videoId: 5 })).toEqual(["dredge", "silt"]);
    expect(select({ videoId: 6 })).toEqual(["dredge"]);
    expect(select({ videoId: 7 })).toEqual([]);
  });

  it("is found by no filter of a series or of a book, and a video filter finds no other word", () => {
    expect(select({ seriesId: 1 })).toEqual(["Awkward", "work out"]);
    expect(select({ bookId: 7 })).toEqual(["bummer"]);
    expect(select({ videoId: 5, bookId: 7 })).toEqual([]);
    expect(select({ videoId: 5, seriesId: 1 })).toEqual([]);
  });

  it("is listed once per video, alphabetically, with the meaning met there", () => {
    const met = wordsByVideo(EVERY_WORD);

    expect(met.get(5)).toEqual([
      { wordId: 6, term: "dredge", meaning: "draguer" },
      { wordId: 5, term: "silt", meaning: "limon" },
    ]);
    expect(met.get(6)).toEqual([
      { wordId: 6, term: "dredge", meaning: "racler" },
    ]);
    expect(met.size).toBe(2);
    expect(wordsByEpisode(EVERY_WORD).size).toBe(wordsByEpisode(WORDS).size);
  });

  it("counts the sightings its video would take with it", () => {
    expect(sightingsInVideo(EVERY_WORD, 5)).toBe(3);
    expect(sightingsInVideo(EVERY_WORD, 6)).toBe(1);
    expect(sightingsInVideo(EVERY_WORD, 7)).toBe(0);
    expect(sightingsInSeries(EVERY_WORD, 1)).toBe(sightingsInSeries(WORDS, 1));
    expect(sightingsInBook(EVERY_WORD, 7)).toBe(sightingsInBook(WORDS, 7));
  });

  it("puts its video among the filters, by title, beside the series and the books", () => {
    const filters = filterOptionsOf(EVERY_WORD);

    expect(filters.videos).toEqual([
      { videoId: 6, title: "A clinker dinghy" },
      { videoId: 5, title: "Why harbours silt up" },
    ]);
    expect(filters.series).toEqual(filterOptionsOf(WORDS).series);
    expect(filters.books).toEqual(filterOptionsOf(WORDS).books);
  });

  it("has no page", () => {
    const edit = {
      day: unsafeCalendarDate(2026, 11, 2),
      line: null,
      contextNote: null,
    };

    expect(
      validateSightingEdit(HARBOUR_VIDEO, { ...edit, page: null }).ok,
    ).toBe(true);
    expect(validateSightingEdit(HARBOUR_VIDEO, { ...edit, page: 3 })).toEqual({
      ok: false,
      issues: [{ path: ["page"], message: PAGE_ONLY_IN_A_BOOK_MESSAGE }],
    });
  });
});
