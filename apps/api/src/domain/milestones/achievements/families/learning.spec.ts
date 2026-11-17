import { describe, expect, it } from "vitest";
import {
  bookPlace,
  daysAgo,
  episodePlace,
  historyBook,
  historyViewing,
  historyWith,
  historyWord,
  pointsOf,
} from "../../../../../test/achievement-history.js";

const OFFICE = {
  id: 1,
  episodes: [
    { id: 11, season: 1 },
    { id: 12, season: 1 },
    { id: 21, season: 2 },
  ],
  viewings: [
    historyViewing(1, 11, daysAgo(9)),
    historyViewing(2, 12, daysAgo(8), { subtitles: "french" }),
    historyViewing(3, 12, daysAgo(7), { subtitles: "none" }),
    historyViewing(4, 21, daysAgo(5), { audioLanguage: "french" }),
  ],
};

const HISTORY = historyWith({
  series: [OFFICE, { id: 2, episodes: [{ id: 31, season: 1 }], viewings: [] }],
  books: [
    historyBook(1, {
      status: "finished",
      finishedOn: daysAgo(3),
      pageCount: 420,
      marks: [
        { day: daysAgo(9), page: 30 },
        { day: daysAgo(8), page: 45 },
        { day: daysAgo(3), page: 420 },
      ],
    }),
    historyBook(2, {
      language: "french",
      status: "finished",
      finishedOn: daysAgo(6),
      pageCount: 120,
      marks: [{ day: daysAgo(8), page: 20 }],
    }),
    historyBook(3, { status: "finished", finishedOn: null }),
  ],
  words: [
    historyWord(1, [
      [episodePlace(1), daysAgo(9)],
      [episodePlace(1, 2), daysAgo(8)],
      [bookPlace(1), daysAgo(7)],
    ]),
    historyWord(2, [[episodePlace(1), daysAgo(7)]]),
    historyWord(3, [[bookPlace(1), daysAgo(4)]]),
    historyWord(4, [[episodePlace(2), daysAgo(4)]]),
    historyWord(5, []),
  ],
});

describe("episodes", () => {
  it("counts the viewings with English audio", () => {
    expect(pointsOf("episodes", HISTORY)).toEqual([
      ["2026-11-08", 1],
      ["2026-11-09", 2],
      ["2026-11-10", 3],
    ]);
  });

  it("counts those with the subtitles asked", () => {
    expect(pointsOf("episodes", HISTORY, { subtitles: "not-french" })).toEqual([
      ["2026-11-08", 1],
      ["2026-11-10", 2],
    ]);
    expect(pointsOf("episodes", HISTORY, { subtitles: "none" })).toEqual([
      ["2026-11-10", 1],
    ]);
  });
});

describe("pages-read", () => {
  it("adds the pages read of every book", () => {
    expect(pointsOf("pages-read", HISTORY)).toEqual([
      ["2026-11-08", 30],
      ["2026-11-09", 45],
      ["2026-11-09", 65],
      ["2026-11-14", 440],
    ]);
  });

  it("adds the pages of the books in one language", () => {
    expect(pointsOf("pages-read", HISTORY, { language: "french" })).toEqual([
      ["2026-11-09", 20],
    ]);
  });

  it("is the most pages in one day", () => {
    expect(pointsOf("pages-read", HISTORY, { inOneDay: true })).toEqual([
      ["2026-11-08", 30],
      ["2026-11-09", 35],
      ["2026-11-14", 375],
    ]);
  });
});

describe("words-learned", () => {
  it("counts the words on the day they were first met", () => {
    expect(pointsOf("words-learned", HISTORY)).toEqual([
      ["2026-11-08", 1],
      ["2026-11-10", 2],
      ["2026-11-13", 3],
      ["2026-11-13", 4],
    ]);
  });
});

describe("books-finished", () => {
  it("counts the finished books on the day they were finished", () => {
    expect(pointsOf("books-finished", HISTORY)).toEqual([
      ["2026-11-11", 1],
      ["2026-11-14", 2],
    ]);
  });

  it("counts those in a language or of a minimum length", () => {
    expect(
      pointsOf("books-finished", HISTORY, { language: "english" }),
    ).toEqual([["2026-11-14", 1]]);
    expect(pointsOf("books-finished", HISTORY, { minPages: 400 })).toEqual([
      ["2026-11-14", 1],
    ]);
  });
});

describe("words-from-one-source", () => {
  it("is the most words met in one series or one book", () => {
    expect(pointsOf("words-from-one-source", HISTORY)).toEqual([
      ["2026-11-08", 1],
      ["2026-11-10", 2],
    ]);
  });

  it("looks at series only or at books only", () => {
    expect(
      pointsOf("words-from-one-source", HISTORY, { source: "series" }),
    ).toEqual([
      ["2026-11-08", 1],
      ["2026-11-10", 2],
    ]);
    expect(
      pointsOf("words-from-one-source", HISTORY, { source: "book" }),
    ).toEqual([
      ["2026-11-10", 1],
      ["2026-11-13", 2],
    ]);
  });
});

describe("seasons-watched", () => {
  it("counts a season on the day its last episode was first watched", () => {
    expect(pointsOf("seasons-watched", HISTORY)).toEqual([
      ["2026-11-09", 1],
      ["2026-11-12", 2],
    ]);
  });

  it("counts a whole series", () => {
    expect(pointsOf("seasons-watched", HISTORY, { wholeSeries: true })).toEqual(
      [["2026-11-12", 1]],
    );
  });
});

describe("learning-days-in-a-row", () => {
  it("is the longest run of days with an English episode, ten pages or a new meaning", () => {
    expect(pointsOf("learning-days-in-a-row", HISTORY)).toEqual([
      ["2026-11-08", 1],
      ["2026-11-09", 2],
      ["2026-11-10", 3],
    ]);
  });
});
