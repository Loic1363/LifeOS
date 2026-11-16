import type {
  SeriesVocabulary,
  SeriesVocabularyEpisode,
  VocabularyEntry,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  COLLAPSED,
  allCollapsed,
  allExpanded,
  defaultExpansion,
  emptyEpisodesShown,
  entriesOf,
  episodeHeading,
  episodeOpened,
  episodeToggled,
  episodeWordPlace,
  fullExpansion,
  initialState,
  listedSeasons,
  searched,
  seasonSummary,
  seasonToggled,
  seriesTotalsLine,
} from "./series-vocabulary-view";
import {
  entryMatches,
  matchLine,
  meaningOf,
  ownNoteBesideMeaning,
  partOfSpeechText,
} from "./vocabulary-entry-view";

interface EntryTexts {
  readonly translation?: string | null;
  readonly ownNote?: string | null;
  readonly line?: string | null;
  readonly contextNote?: string | null;
}

function entry(
  sightingId: number,
  wordId: number,
  term: string,
  texts: EntryTexts = {},
): VocabularyEntry {
  return {
    sightingId,
    day: "2026-11-10",
    line: texts.line ?? null,
    contextNote: texts.contextNote ?? null,
    word: { id: wordId, term, phonetic: null, audioUrl: null },
    sense: {
      id: wordId * 10,
      partOfSpeech: "verb",
      translation:
        texts.translation === undefined ? "traduction" : texts.translation,
      ownNote: texts.ownNote ?? null,
    },
  };
}

function episode(
  id: number,
  number: number,
  entries: VocabularyEntry[] = [],
): SeriesVocabularyEpisode {
  return {
    id,
    number,
    title: `Episode ${String(number)}`,
    wordCount: new Set(entries.map((each) => each.word.id)).size,
    entries,
  };
}

const AWKWARD_PILOT = entry(1, 1, "awkward", {
  translation: "gênant, embarrassant",
  line: "Well, that was awkward.",
});
const PRANK = entry(2, 2, "prank", {
  translation: "farce",
  contextNote: "Jim and the stapler",
});
const WORK_OUT = entry(3, 3, "work out", {
  translation: "s'entraîner",
  ownNote: "à la salle",
});
const AWKWARD_AGAIN = entry(4, 1, "awkward", {
  translation: "gênant, embarrassant",
});
const BUMMER = entry(5, 4, "bummer", {
  translation: null,
  ownNote: "Une déception",
});

const OFFICE: SeriesVocabulary = {
  seriesId: 7,
  name: "The Office",
  coverUrl: null,
  totals: { words: 4, sightings: 5, episodes: 3 },
  latestViewingSeason: 2,
  seasons: [
    {
      number: 1,
      wordCount: 3,
      episodes: [
        episode(11, 1, [AWKWARD_PILOT, PRANK]),
        episode(12, 2),
        episode(13, 3, [WORK_OUT]),
      ],
    },
    {
      number: 2,
      wordCount: 2,
      episodes: [episode(21, 1), episode(22, 2, [AWKWARD_AGAIN, BUMMER])],
    },
    { number: 3, wordCount: 0, episodes: [episode(31, 1)] },
  ],
};

function withLatestViewing(season: number | null): SeriesVocabulary {
  return { ...OFFICE, latestViewingSeason: season };
}

function listing(
  text: string,
  showsEmptyEpisodes = false,
): readonly (readonly [number, readonly number[]])[] {
  return listedSeasons(OFFICE, text, showsEmptyEpisodes).map(
    (season) =>
      [season.number, season.episodes.map((each) => each.id)] as const,
  );
}

describe("the default expansion of a series vocabulary", () => {
  it("opens the season of the latest viewing and expands its episodes with words", () => {
    expect(defaultExpansion(OFFICE, null)).toEqual({
      seasons: [2],
      episodes: [22],
    });
    expect(defaultExpansion(withLatestViewing(1), null)).toEqual({
      seasons: [1],
      episodes: [11, 13],
    });
  });

  it("also opens the last season with words when the latest viewing is in a season without any", () => {
    expect(defaultExpansion(withLatestViewing(3), null)).toEqual({
      seasons: [3, 2],
      episodes: [22],
    });
  });

  it("opens the last season with words when nothing was watched", () => {
    expect(defaultExpansion(withLatestViewing(null), null)).toEqual({
      seasons: [2],
      episodes: [22],
    });
  });

  it("opens nothing in a series without words and without viewing", () => {
    const empty: SeriesVocabulary = {
      ...OFFICE,
      latestViewingSeason: null,
      totals: { words: 0, sightings: 0, episodes: 0 },
      seasons: [{ number: 1, wordCount: 0, episodes: [episode(11, 1)] }],
    };

    expect(defaultExpansion(empty, null)).toEqual(COLLAPSED);
  });

  it("opens on a given episode: its season, the episodes with words of that season, and itself", () => {
    expect(defaultExpansion(OFFICE, 13)).toEqual({
      seasons: [1],
      episodes: [11, 13],
    });
    expect(defaultExpansion(OFFICE, 12)).toEqual({
      seasons: [1],
      episodes: [11, 13, 12],
    });
  });

  it("falls back to the latest viewing for an episode of another series", () => {
    expect(defaultExpansion(OFFICE, 999)).toEqual({
      seasons: [2],
      episodes: [22, 999],
    });
  });
});

describe("the seasons and episodes listed", () => {
  it("are those with words, in order, while the switch is off", () => {
    expect(listing("")).toEqual([
      [1, [11, 13]],
      [2, [22]],
    ]);
  });

  it("are all of them once episodes without words are shown", () => {
    expect(listing("", true)).toEqual([
      [1, [11, 12, 13]],
      [2, [21, 22]],
      [3, [31]],
    ]);
  });

  it("keep every entry of an episode, in the order received", () => {
    expect(
      listedSeasons(OFFICE, "", false)[0]?.episodes[0]?.entries.map(
        (each) => each.word.term,
      ),
    ).toEqual(["awkward", "prank"]);
  });
});

describe("the search within a series", () => {
  it("keeps the entries whose term, French meaning, line or note matches", () => {
    expect(listing("AWK")).toEqual([
      [1, [11]],
      [2, [22]],
    ]);
    expect(listing("entrainer")).toEqual([[1, [13]]]);
    expect(listing("that was")).toEqual([[1, [11]]]);
    expect(listing("stapler")).toEqual([[1, [11]]]);
    expect(listing("salle")).toEqual([[1, [13]]]);
    expect(listing("deception")).toEqual([[2, [22]]]);
    expect(listing("zzz")).toEqual([]);
  });

  it("lists only the matching entries and counts them again", () => {
    const [season] = listedSeasons(OFFICE, "prank", false);
    const [pilot] = season?.episodes ?? [];

    expect(pilot?.entries).toEqual([PRANK]);
    expect(pilot?.wordCount).toBe(1);
    expect(season?.wordCount).toBe(1);
  });

  it("ignores the switch: an episode without words never matches", () => {
    expect(listing("awk", true)).toEqual(listing("awk"));
  });

  it("matches without accents or case, and everything for a blank text", () => {
    expect(entryMatches(AWKWARD_PILOT, "GENANT")).toBe(true);
    expect(entryMatches(AWKWARD_PILOT, "  awk ")).toBe(true);
    expect(entryMatches(AWKWARD_PILOT, "prank")).toBe(false);
    expect(listing("   ")).toEqual(listing(""));
  });

  it("counts the words found among those of the series", () => {
    expect(matchLine(entriesOf(listedSeasons(OFFICE, "awk", false)), 4)).toBe(
      "1 of 4 words",
    );
  });
});

describe("the state of the series vocabulary page", () => {
  const start = initialState(OFFICE, null);

  it("starts without search, with episodes without words hidden", () => {
    expect(start).toEqual({
      text: "",
      showsEmptyEpisodes: false,
      expansion: { seasons: [2], episodes: [22] },
      expansionBeforeSearch: { seasons: [2], episodes: [22] },
    });
  });

  it("opens and closes a season, expands and collapses an episode", () => {
    const opened = seasonToggled(start, 1);
    expect(opened.expansion.seasons).toEqual([2, 1]);
    expect(seasonToggled(opened, 2).expansion.seasons).toEqual([1]);
    const expanded = episodeToggled(start, 11);
    expect(expanded.expansion.episodes).toEqual([22, 11]);
    expect(episodeToggled(expanded, 22).expansion.episodes).toEqual([11]);
  });

  it("expands every season and every episode with words, or collapses the episodes and leaves the seasons as they are", () => {
    expect(allExpanded(start, OFFICE).expansion).toEqual({
      seasons: [1, 2, 3],
      episodes: [11, 13, 22],
    });
    expect(fullExpansion(OFFICE.seasons)).toEqual(
      allExpanded(start, OFFICE).expansion,
    );
    expect(allCollapsed(allExpanded(start, OFFICE)).expansion).toEqual({
      seasons: [1, 2, 3],
      episodes: [],
    });
    expect(allCollapsed(start).expansion).toEqual({
      seasons: start.expansion.seasons,
      episodes: [],
    });
    expect(allCollapsed({ ...start, expansion: COLLAPSED }).expansion).toEqual(
      COLLAPSED,
    );
  });

  it("shows the episodes without words on demand and keeps the expansion", () => {
    const shown = emptyEpisodesShown(start, true);

    expect(shown.showsEmptyEpisodes).toBe(true);
    expect(shown.expansion).toEqual(start.expansion);
    expect(emptyEpisodesShown(shown, false).showsEmptyEpisodes).toBe(false);
  });

  it("expands the matching episodes of every season while searching", () => {
    const searching = searched(start, OFFICE, "awk");

    expect(searching.text).toBe("awk");
    expect(searching.expansion).toEqual({
      seasons: [1, 2],
      episodes: [11, 22],
    });
    expect(searched(searching, OFFICE, "work").expansion).toEqual({
      seasons: [1],
      episodes: [13],
    });
  });

  it("gives back the expansion of before the search once the field is cleared", () => {
    const before = episodeToggled(seasonToggled(start, 1), 13);
    const searching = searched(searched(before, OFFICE, "a"), OFFICE, "awk");

    expect(searched(searching, OFFICE, "").expansion).toEqual(before.expansion);
    expect(searched(before, OFFICE, "  ").expansion).toEqual(before.expansion);
  });

  it("opens the season and the episode a word is being added to", () => {
    expect(episodeOpened(start, 1, 12).expansion).toEqual({
      seasons: [2, 1],
      episodes: [22, 12],
    });
    expect(episodeOpened(start, 2, 22).expansion).toEqual(start.expansion);
  });
});

describe("the texts of the series vocabulary page", () => {
  it("total the words, the sightings and the episodes", () => {
    expect(seriesTotalsLine({ words: 34, sightings: 41, episodes: 9 })).toBe(
      "34 words · 41 sightings · 9 episodes",
    );
    expect(seriesTotalsLine({ words: 1, sightings: 1, episodes: 1 })).toBe(
      "1 word · 1 sighting · 1 episode",
    );
  });

  it("summarise a season by its words and its episodes with words", () => {
    expect(OFFICE.seasons.map(seasonSummary)).toEqual([
      "3 words · 2 episodes",
      "2 words · 1 episode",
      "0 words · 0 episodes",
    ]);
  });

  it("name an episode by its number and title", () => {
    expect(episodeHeading(episode(11, 1))).toBe("E1 · Episode 1");
    expect(episodeHeading({ ...episode(11, 4), title: "" })).toBe("E4");
  });

  it("name the place of a new word by series, episode code and title", () => {
    expect(episodeWordPlace("The Office", 3, episode(41, 13))).toEqual({
      kind: "episode",
      episodeId: 41,
      title: "The Office · S3 E13 · Episode 13",
    });
  });

  it("show the French meaning, or the own note when there is none", () => {
    expect(meaningOf(WORK_OUT)).toBe("s'entraîner");
    expect(ownNoteBesideMeaning(WORK_OUT)).toBe("à la salle");
    expect(meaningOf(BUMMER)).toBe("Une déception");
    expect(ownNoteBesideMeaning(BUMMER)).toBeNull();
    expect(partOfSpeechText(WORK_OUT)).toBe("verb");
  });
});
