import type { BookSummary, SeriesSummary } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  BOOK_STATUS_LABELS,
  SERIES_STATUS_LABELS,
  viewingLanguagesText,
} from "./learning-labels";
import {
  bookLines,
  bookRemovalQuestion,
  groupByStatus,
  learningDaySummary,
  nextEpisodeLabel,
  seriesCaption,
  seriesLines,
  seriesRemovalQuestion,
} from "./library-view";
import { englishWording } from "../../style";

const THE_OFFICE: SeriesSummary = {
  id: 1,
  name: "The Office",
  premieredYear: 2005,
  endedYear: 2013,
  network: "NBC",
  status: "in_progress",
  coverUrl: null,
  progress: {
    episodeCount: 201,
    watchedEpisodes: 112,
    viewingCount: 214,
    latest: { season: 3, number: 12, seasonEpisodeCount: 26 },
    next: { episodeId: 40, season: 3, number: 13, title: "The Return" },
  },
  wordCount: 0,
};

const BOOK: BookSummary = {
  id: 1,
  title: "La plus secrète mémoire des hommes",
  authors: ["Mohamed Mbougar Sarr"],
  language: "french",
  pageCount: 320,
  status: "in_progress",
  coverUrl: null,
  currentPage: 142,
  startedOn: "2026-11-01",
  finishedOn: null,
};

function totals(english: number, french: number, pagesRead: number) {
  return {
    episodes: english + french,
    episodesByAudio: { english, french },
    pagesRead,
  };
}

describe("library groups", () => {
  it("come in the order watching, wanted, finished, dropped, without the empty ones", () => {
    const groups = groupByStatus(
      [
        { ...THE_OFFICE, id: 1, status: "finished" as const },
        { ...THE_OFFICE, id: 2, status: "in_progress" as const },
        { ...THE_OFFICE, id: 3, status: "want" as const },
        { ...THE_OFFICE, id: 4, status: "in_progress" as const },
      ],
      SERIES_STATUS_LABELS,
    );

    expect(
      groups.map((group) => [group.label, group.items.map((item) => item.id)]),
    ).toEqual([
      ["Watching", [2, 4]],
      ["Want to watch", [3]],
      ["Finished", [1]],
    ]);
  });

  it("are named for reading on the book side", () => {
    expect(
      groupByStatus(
        [BOOK, { ...BOOK, status: "want" }],
        BOOK_STATUS_LABELS,
      ).map((group) => group.label),
    ).toEqual(["Reading", "Want to read"]);
  });
});

describe("series lines", () => {
  it("give the position of the latest viewing and the distinct episodes watched", () => {
    expect(seriesLines(THE_OFFICE)).toEqual([
      "S3 · E12 of 26",
      "112 of 201 episodes",
    ]);
  });

  it("never show the number of viewings", () => {
    expect(seriesLines(THE_OFFICE).join(" ")).not.toContain("214");
  });

  it("give only the count before the first viewing", () => {
    expect(
      seriesLines({
        ...THE_OFFICE,
        progress: {
          ...THE_OFFICE.progress,
          watchedEpisodes: 0,
          viewingCount: 0,
          latest: null,
        },
      }),
    ).toEqual(["0 of 201 episodes"]);
  });

  it("name the years and the broadcaster, and the next episode", () => {
    expect(seriesCaption(THE_OFFICE)).toBe("2005–2013 · NBC");
    expect(seriesCaption({ ...THE_OFFICE, network: null })).toBe("2005–2013");
    expect(
      seriesCaption({ premieredYear: null, endedYear: null, network: null }),
    ).toBe("");
    expect(
      nextEpisodeLabel(THE_OFFICE.progress.next ?? never(), englishWording),
    ).toBe("Next: S3 E13");
  });
});

function never(): never {
  throw new Error("The sample has a next episode");
}

describe("book lines", () => {
  it("give the authors, then the current page with its share", () => {
    expect(bookLines(BOOK)).toEqual([
      "Mohamed Mbougar Sarr",
      "142 of 320 pages · 44 %",
    ]);
  });

  it("give the page alone, without a percentage, when the page count is unknown", () => {
    expect(bookLines({ ...BOOK, pageCount: null, authors: [] })).toEqual([
      "Page 142",
    ]);
  });

  it("give the finish date of a finished book", () => {
    expect(
      bookLines({
        ...BOOK,
        status: "finished",
        currentPage: 320,
        finishedOn: "2026-10-24",
      })[1],
    ).toBe("Finished 24 Oct 2026");
  });
});

describe("removal questions", () => {
  it("name what goes with a series", () => {
    expect(seriesRemovalQuestion("The Office", 214)).toBe(
      'Remove "The Office" and its 214 viewings?',
    );
    expect(seriesRemovalQuestion("The Office", 1)).toBe(
      'Remove "The Office" and its viewing?',
    );
    expect(seriesRemovalQuestion("The Office", 0)).toBe('Remove "The Office"?');
  });

  it("name the word sightings that go with a series or a book", () => {
    expect(seriesRemovalQuestion("The Office", 43, 12)).toBe(
      'Remove "The Office", its 43 viewings and its 12 word sightings?',
    );
    expect(seriesRemovalQuestion("The Office", 0, 1)).toBe(
      'Remove "The Office" and its word sighting?',
    );
    expect(bookRemovalQuestion("Bird Box", 4, 3)).toBe(
      'Remove "Bird Box", its 4 progress entries and its 3 word sightings?',
    );
    expect(bookRemovalQuestion("Bird Box", 0, 2)).toBe(
      'Remove "Bird Box" and its 2 word sightings?',
    );
  });

  it("name what goes with a book", () => {
    expect(bookRemovalQuestion("L'Étranger", 5)).toBe(
      'Remove "L\'Étranger" and its 5 progress entries?',
    );
    expect(bookRemovalQuestion("L'Étranger", 1)).toBe(
      'Remove "L\'Étranger" and its progress entry?',
    );
    expect(bookRemovalQuestion("L'Étranger", 0)).toBe('Remove "L\'Étranger"?');
  });
});

describe("summary of a learning day", () => {
  it("is the episodes and the pages, for the entry panel", () => {
    expect(learningDaySummary(totals(2, 0, 30), englishWording)).toBe(
      "2 episodes · 30 pages",
    );
    expect(learningDaySummary(totals(1, 0, 0), englishWording)).toBe(
      "1 episode",
    );
    expect(learningDaySummary(totals(0, 0, 1), englishWording)).toBe("1 page");
    expect(learningDaySummary(totals(0, 0, 0), englishWording)).toBe("");
  });

  it("names the audio language for the Today card", () => {
    expect(learningDaySummary(totals(2, 0, 30), englishWording, true)).toBe(
      "2 episodes in English · 30 pages",
    );
    expect(learningDaySummary(totals(0, 1, 0), englishWording, true)).toBe(
      "1 episode in French",
    );
    expect(learningDaySummary(totals(2, 1, 30), englishWording, true)).toBe(
      "3 episodes, 2 in English · 30 pages",
    );
  });
});

describe("languages of a viewing", () => {
  it("are written as the audio and the subtitles", () => {
    expect(viewingLanguagesText("english", "english", englishWording)).toBe(
      "English, English subtitles",
    );
    expect(viewingLanguagesText("french", "none", englishWording)).toBe(
      "French, no subtitles",
    );
  });
});
