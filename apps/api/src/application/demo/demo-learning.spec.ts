import { describe, expect, it } from "vitest";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import {
  addDays,
  compareCalendarDates,
  daysBetween,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  type ReadingMark,
  placeMark,
  withPagesRead,
} from "../../domain/learning/reading-progress.js";
import { seriesProgress } from "../../domain/learning/series-progress.js";
import {
  DEMO_PAGES_READ_TODAY,
  DEMO_VIEWING_DAYS,
  generateDemoLearning,
} from "./demo-learning.js";

const TODAY = unsafeCalendarDate(2026, 11, 14);

describe("demo series", () => {
  const { series } = generateDemoLearning(TODAY);

  it("is The Office with its first four seasons, built without any network access", () => {
    expect(series).toMatchObject({ tvmazeId: 526, name: "The Office" });
    expect(
      [1, 2, 3, 4].map(
        (season) =>
          series.episodes.filter((episode) => episode.season === season).length,
      ),
    ).toEqual([6, 22, 25, 19]);
    expect(series.episodes[0]).toMatchObject({
      title: "Pilot",
      airDate: unsafeCalendarDate(2005, 3, 24),
    });
  });

  it("was watched over the last weeks, up to season 3 episode 12 today", () => {
    const days = series.viewings.map((viewing) =>
      daysBetween(viewing.day, TODAY),
    );
    const latest = [...series.viewings]
      .filter((viewing) => compareCalendarDates(viewing.day, TODAY) === 0)
      .at(-1);

    expect(Math.max(...days)).toBeLessThan(DEMO_VIEWING_DAYS);
    expect(Math.min(...days)).toBe(0);
    expect(latest).toMatchObject({ season: 3, number: 12 });
  });

  it("holds two episodes in English today and a few rewatches", () => {
    const today = series.viewings.filter(
      (viewing) => compareCalendarDates(viewing.day, TODAY) === 0,
    );
    const seen = new Set(
      series.viewings.map(
        (viewing) => `${String(viewing.season)}x${String(viewing.number)}`,
      ),
    );

    expect(today.map((viewing) => viewing.audioLanguage)).toEqual([
      "english",
      "english",
    ]);
    expect(series.viewings).toHaveLength(43);
    expect(seen.size).toBe(40);
  });
});

describe("demo books", () => {
  const { books } = generateDemoLearning(TODAY);

  it("are one finished and one current book in each language", () => {
    expect(books.map((book) => [book.language, book.status]).sort()).toEqual([
      ["english", "finished"],
      ["english", "in_progress"],
      ["french", "finished"],
      ["french", "in_progress"],
    ]);
  });

  it("have entries that every book accepts in day order", () => {
    for (const book of books) {
      let placed: readonly ReadingMark[] = [];
      for (const mark of book.marks) {
        const result = placeMark(placed, mark, book.pageCount);
        expect(result.ok, `${book.title} page ${String(mark.page)}`).toBe(true);
        placed = result.ok ? result.value : placed;
      }
      expect(placed).toHaveLength(book.marks.length);
    }
  });

  it("end a finished book on its last page, on its finish date", () => {
    for (const book of books.filter((each) => each.status === "finished")) {
      expect(book.marks.at(-1)).toEqual({
        day: book.finishedOn,
        page: book.pageCount,
      });
    }
  });

  it("hold thirty pages read today in the current French book only", () => {
    const readToday = books.map(
      (book) =>
        withPagesRead(book.marks).find(
          (entry) => compareCalendarDates(entry.day, TODAY) === 0,
        )?.pagesRead ?? 0,
    );

    expect(readToday).toEqual([0, DEMO_PAGES_READ_TODAY, 0, 0]);
    expect(DEMO_PAGES_READ_TODAY).toBe(30);
  });
});

describe("demo learning in the library", () => {
  it("gives a series in progress whose next episode is season 3 episode 13", async () => {
    const store = createFakeLearningStore();
    const { series } = generateDemoLearning(TODAY);
    const added = await store.series.add({
      ...series,
      cover: null,
      status: "in_progress",
      takenAt: new Date("2026-11-14T10:00:00Z"),
    });
    for (const viewing of series.viewings) {
      const episode = added.episodes.find(
        (each) =>
          each.season === viewing.season && each.number === viewing.number,
      );
      await store.series.addViewing({
        episodeId: episode?.id ?? 0,
        day: viewing.day,
        audioLanguage: viewing.audioLanguage,
        subtitles: viewing.subtitles,
      });
    }

    const stored = await store.series.find(added.id);
    expect(
      seriesProgress(stored?.episodes ?? [], stored?.viewings ?? []),
    ).toMatchObject({
      episodeCount: 72,
      watchedEpisodes: 40,
      viewingCount: 43,
      latest: { season: 3, number: 12, seasonEpisodeCount: 25 },
      next: { season: 3, number: 13 },
    });
    expect(addDays(TODAY, 0)).toEqual(TODAY);
  });
});
