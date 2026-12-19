import type {
  LookupSense,
  SightingPlace,
  VocabularyFilters,
  WordDetail,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  draftOfLookupSense,
  draftOfSense,
  draftProblem,
  isAnotherForm,
  isPageText,
  ownDraftFor,
  pageProblem,
  senseInputOf,
  senseUpdateOf,
  sensesNotStored,
  sightingInputOf,
  type WordPlace,
} from "./add-word";
import {
  EVERYWHERE,
  NO_FILTER,
  alsoMetLine,
  episodeOptions,
  isFiltered,
  placeLabel,
  placeTitle,
  placesMet,
  quoted,
  seasonOptions,
  lastSenseRemovalQuestion,
  senseRemovalQuestion,
  vocabularyQueryOf,
  vocabularyTargetOf,
  whereOptions,
  wordRemovalQuestion,
} from "./vocabulary-view";
import { englishWording } from "../../style";

const SALESMEN: SightingPlace = {
  kind: "episode",
  seriesId: 1,
  seriesName: "The Office",
  episodeId: 313,
  season: 3,
  number: 13,
  title: "Traveling Salesmen",
};
const FRIENDS: SightingPlace = {
  kind: "episode",
  seriesId: 2,
  seriesName: "Friends",
  episodeId: 203,
  season: 2,
  number: 3,
  title: "",
};
const BIRD_BOX: SightingPlace = {
  kind: "book",
  bookId: 7,
  title: "Bird Box",
  page: 54,
};

function wordMetIn(
  sightings: readonly (readonly [number, SightingPlace, string])[],
): WordDetail {
  return {
    id: 5,
    term: "work out",
    phonetic: null,
    audioUrl: null,
    sourceUrl: null,
    sightingCount: sightings.length,
    senses: [
      {
        id: 9,
        partOfSpeech: "verb",
        definition: "To exercise.",
        translation: "s'entraîner",
        example: null,
        source: "dictionary",
        ownNote: null,
        sightings: sightings.map(([id, place, day]) => ({
          id,
          place,
          day,
          line: null,
          contextNote: null,
        })),
      },
    ],
  };
}

const FILTERS: VocabularyFilters = {
  series: [
    {
      seriesId: 1,
      name: "The Office",
      seasons: [
        {
          number: 1,
          episodes: [{ episodeId: 101, number: 1, title: "Pilot" }],
        },
        {
          number: 3,
          episodes: [
            { episodeId: 313, number: 13, title: "Traveling Salesmen" },
          ],
        },
      ],
    },
  ],
  books: [{ bookId: 7, title: "Bird Box" }],
  videos: [{ videoId: 12, title: "Why harbours silt up" }],
};

describe("a place where a word was met", () => {
  it("is named by its series and episode code, or its book and page", () => {
    expect(placeLabel(SALESMEN)).toBe("The Office S3 E13");
    expect(placeLabel(BIRD_BOX)).toBe("Bird Box, p. 54");
    expect(placeLabel({ ...BIRD_BOX, page: null })).toBe("Bird Box");
  });

  it("carries the episode title in its long form", () => {
    expect(placeTitle(SALESMEN)).toBe(
      "The Office · S3 E13 · Traveling Salesmen",
    );
    expect(placeTitle(FRIENDS)).toBe("Friends · S2 E3");
    expect(placeTitle(BIRD_BOX)).toBe("Bird Box, p. 54");
  });

  it("is named by its title when it is a video, with its channel in the long form", () => {
    const video = {
      kind: "video",
      videoId: 12,
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
    } as const;

    expect(placeLabel(video)).toBe("Why harbours silt up");
    expect(placeTitle(video)).toBe("Why harbours silt up · Tidewater Notes");
    expect(
      placesMet(
        wordMetIn([
          [1, video, "2026-11-09"],
          [2, { ...video }, "2026-11-12"],
          [3, { ...video, videoId: 13 }, "2026-11-10"],
          [4, SALESMEN, "2026-11-08"],
        ]),
      ),
    ).toEqual([video, { ...video, videoId: 13 }, SALESMEN]);
  });

  it("is listed once per word, the most recent first", () => {
    const word = wordMetIn([
      [1, FRIENDS, "2026-11-09"],
      [2, SALESMEN, "2026-11-12"],
      [3, SALESMEN, "2026-11-14"],
      [4, BIRD_BOX, "2026-11-10"],
    ]);

    expect(placesMet(word)).toEqual([SALESMEN, BIRD_BOX, FRIENDS]);
    expect(alsoMetLine(word)).toBe(
      "Also met in Bird Box, p. 54, Friends S2 E3",
    );
  });

  it("gives no other place for a word met in one place, or never", () => {
    expect(alsoMetLine(wordMetIn([[1, SALESMEN, "2026-11-12"]]))).toBeNull();
    expect(alsoMetLine(wordMetIn([]))).toBeNull();
  });
});

describe("removal questions", () => {
  it("name the meanings and sightings that go with a word", () => {
    expect(
      wordRemovalQuestion(
        wordMetIn([
          [1, FRIENDS, "2026-11-09"],
          [2, SALESMEN, "2026-11-12"],
        ]),
      ),
    ).toBe('Remove "work out" with its meaning and 2 sightings?');
    expect(wordRemovalQuestion(wordMetIn([]))).toBe(
      'Remove "work out" with its meaning?',
    );
  });

  it("say that the word goes with its last meaning", () => {
    expect(lastSenseRemovalQuestion("work out")).toBe(
      'Remove this meaning and the word "work out"?',
    );
  });

  it("name the sightings that go with a meaning", () => {
    expect(senseRemovalQuestion(0)).toBe("Remove this meaning?");
    expect(senseRemovalQuestion(1)).toBe(
      "Remove this meaning and its sighting?",
    );
    expect(senseRemovalQuestion(3)).toBe(
      "Remove this meaning and its 3 sightings?",
    );
  });
});

describe("the filters of the Vocabulary view", () => {
  it("offer everywhere, each series, each book and each video", () => {
    expect(whereOptions(FILTERS)).toEqual([
      { value: EVERYWHERE, label: "Everywhere" },
      { value: "series:1", label: "The Office" },
      { value: "book:7", label: "Bird Box" },
      { value: "video:12", label: "Why harbours silt up" },
    ]);
  });

  it("ask for the words of the chosen video, which has no vocabulary page of its own", () => {
    const inVideo = { ...NO_FILTER, where: "video:12" };

    expect(vocabularyQueryOf("", inVideo, "recent")).toMatchObject({
      videoId: 12,
      seriesId: undefined,
      bookId: undefined,
    });
    expect(seasonOptions(FILTERS, inVideo)).toEqual([]);
    expect(vocabularyTargetOf(inVideo)).toBeNull();
    expect(isFiltered("", inVideo)).toBe(true);
  });

  it("offer the seasons of the chosen series, then the episodes of the chosen season", () => {
    const inSeries = { ...NO_FILTER, where: "series:1" };

    expect(seasonOptions(FILTERS, NO_FILTER)).toEqual([]);
    expect(seasonOptions(FILTERS, { ...NO_FILTER, where: "book:7" })).toEqual(
      [],
    );
    expect(seasonOptions(FILTERS, inSeries)).toEqual([
      { value: EVERYWHERE, label: "All seasons" },
      { value: "1", label: "Season 1" },
      { value: "3", label: "Season 3" },
    ]);
    expect(episodeOptions(FILTERS, inSeries)).toEqual([]);
    expect(episodeOptions(FILTERS, { ...inSeries, season: "3" })).toEqual([
      { value: EVERYWHERE, label: "All episodes" },
      { value: "313", label: "E13 · Traveling Salesmen" },
    ]);
  });

  it("become the query sent to the API", () => {
    expect(vocabularyQueryOf(" work ", NO_FILTER, "recent")).toEqual({
      text: " work ",
      seriesId: undefined,
      bookId: undefined,
      season: undefined,
      episodeId: undefined,
      sort: "recent",
    });
    expect(
      vocabularyQueryOf(
        "",
        { where: "series:1", season: "3", episode: "313" },
        "most_met",
      ),
    ).toMatchObject({ seriesId: 1, season: 3, episodeId: 313 });
    expect(
      vocabularyQueryOf(
        "",
        { where: "book:7", season: "3", episode: "313" },
        "alphabetical",
      ),
    ).toMatchObject({
      bookId: 7,
      seriesId: undefined,
      season: undefined,
      episodeId: undefined,
    });
    expect(
      vocabularyQueryOf(
        "",
        { where: "series:1", season: EVERYWHERE, episode: "313" },
        "recent",
      ),
    ).toMatchObject({ seriesId: 1, season: undefined, episodeId: undefined });
  });

  it("know when they narrow the list", () => {
    expect(isFiltered("  ", NO_FILTER)).toBe(false);
    expect(isFiltered("work", NO_FILTER)).toBe(true);
    expect(isFiltered("", { ...NO_FILTER, where: "book:7" })).toBe(true);
  });
});

describe("a line heard", () => {
  it("is shown between quotation marks", () => {
    expect(quoted("I'm working out today")).toBe("“I'm working out today”");
  });
});

describe("the meaning being written", () => {
  const offered: LookupSense = {
    partOfSpeech: "verb",
    definition: "To exercise.",
    translation: null,
    translationOrigin: null,
    example: "Do you work out?",
  };

  it("starts from the dictionary sense, with an empty French when it has none", () => {
    expect(draftOfLookupSense(offered)).toEqual({
      partOfSpeech: "verb",
      definition: "To exercise.",
      translation: "",
      example: "Do you work out?",
      ownNote: "",
      source: "dictionary",
    });
  });

  it("starts empty for an own meaning, as a phrase for several words, with the suggestion", () => {
    expect(ownDraftFor("pull a prank", "faire une farce")).toMatchObject({
      partOfSpeech: "phrase",
      translation: "faire une farce",
      source: "own",
    });
    expect(ownDraftFor("bummer", null)).toMatchObject({
      partOfSpeech: "noun",
      translation: "",
    });
  });

  it("needs a French translation or an own note", () => {
    const draft = draftOfLookupSense(offered);

    expect(draftProblem(draft, englishWording)).toBe(
      "Write a French translation or an own note.",
    );
    expect(
      draftProblem({ ...draft, translation: " s'entraîner " }, englishWording),
    ).toBeNull();
    expect(
      draftProblem({ ...draft, ownNote: "à la salle" }, englishWording),
    ).toBeNull();
  });

  it("is sent with trimmed texts and empty ones as missing", () => {
    const draft = {
      ...draftOfLookupSense(offered),
      translation: " s'entraîner ",
      example: "  ",
    };

    expect(senseInputOf(draft)).toEqual({
      partOfSpeech: "verb",
      definition: "To exercise.",
      translation: "s'entraîner",
      example: null,
      ownNote: null,
      source: "dictionary",
    });
    expect(senseUpdateOf(draft)).not.toHaveProperty("source");
  });

  it("starts from a stored meaning when it is edited", () => {
    const [sense] = wordMetIn([]).senses;

    expect(sense === undefined ? null : draftOfSense(sense)).toEqual({
      partOfSpeech: "verb",
      definition: "To exercise.",
      translation: "s'entraîner",
      example: "",
      ownNote: "",
      source: "dictionary",
    });
  });

  it("leaves out the dictionary senses the word already holds", () => {
    const other = { ...offered, definition: "To calculate." };

    expect(sensesNotStored([offered, other], wordMetIn([]))).toEqual([other]);
    expect(sensesNotStored([offered, other], null)).toEqual([offered, other]);
  });

  it("knows when the dictionary answered for another form", () => {
    expect(isAnotherForm("working out", "work out")).toBe(true);
    expect(isAnotherForm(" Work Out ", "work out")).toBe(false);
  });
});

describe("where a word is being met", () => {
  const inEpisode: WordPlace = {
    kind: "episode",
    episodeId: 313,
    title: "The Office · S3 E13",
  };
  const inBook: WordPlace = { kind: "book", bookId: 7, title: "Bird Box" };
  const details = {
    page: "",
    day: "2026-11-14" as const,
    line: " I'm working out today ",
    contextNote: "",
  };

  it("is an episode, with the day, the line and no empty note", () => {
    expect(sightingInputOf(inEpisode, details)).toEqual({
      place: { kind: "episode", episodeId: 313 },
      day: "2026-11-14",
      line: "I'm working out today",
      contextNote: null,
    });
  });

  it("is a book with an optional page, and no day when none is chosen", () => {
    expect(
      sightingInputOf(inBook, { ...details, page: "54", day: undefined }),
    ).toEqual({
      place: { kind: "book", bookId: 7, page: 54 },
      line: "I'm working out today",
      contextNote: null,
    });
    expect(sightingInputOf(inBook, details).place).toEqual({
      kind: "book",
      bookId: 7,
      page: null,
    });
  });

  it("accepts a page from 1 to 20,000 only", () => {
    expect(isPageText("")).toBe(true);
    expect(isPageText("54")).toBe(true);
    expect(isPageText("0")).toBe(false);
    expect(isPageText("5a")).toBe(false);
    expect(pageProblem(inBook, "54", englishWording)).toBeNull();
    expect(pageProblem(inBook, "", englishWording)).toBeNull();
    expect(pageProblem(inBook, "20001", englishWording)).toBe(
      "The page is a number from 1 to 20000.",
    );
    expect(pageProblem(inEpisode, "20001", englishWording)).toBeNull();
  });
});
