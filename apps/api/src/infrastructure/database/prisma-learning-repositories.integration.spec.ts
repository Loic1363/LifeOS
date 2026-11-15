import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import type { NewBook } from "../../application/learning/book-repository.js";
import type { CatalogEpisode } from "../../application/learning/catalogs.js";
import type {
  CatalogSnapshot,
  NewSeries,
} from "../../application/learning/series-repository.js";
import {
  type CalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { ViewingDetails } from "../../domain/learning/viewings.js";
import { PrismaBookRepository } from "./prisma-book-repository.js";
import { PrismaCoverRepository } from "./prisma-cover-repository.js";
import { PrismaSeriesRepository } from "./prisma-series-repository.js";

const prisma = createTestPrismaClient();
const series = new PrismaSeriesRepository(prisma);
const books = new PrismaBookRepository(prisma);
const covers = new PrismaCoverRepository(prisma);

const ADDED_AT = new Date("2026-11-14T10:00:00.000Z");
const REFRESHED_AT = new Date("2026-11-20T08:30:00.000Z");
const POSTER = { mediaType: "image/jpeg", content: new Uint8Array([1, 2, 3]) };
const NEW_POSTER = { mediaType: "image/png", content: new Uint8Array([9, 8]) };

function day(dayOfMonth: number): CalendarDate {
  return unsafeCalendarDate(2026, 11, dayOfMonth);
}

function catalogEpisode(
  tvmazeId: number,
  season: number,
  number: number,
  title = `Episode ${String(tvmazeId)}`,
): CatalogEpisode {
  return {
    tvmazeId,
    season,
    number,
    title,
    airDate: unsafeCalendarDate(2005, 3, 24),
  };
}

const THE_OFFICE: NewSeries = {
  tvmazeId: 526,
  name: "The Office",
  premiered: unsafeCalendarDate(2005, 3, 24),
  ended: unsafeCalendarDate(2013, 5, 16),
  network: "NBC",
  tvmazeUrl: "https://www.tvmaze.com/shows/526/the-office",
  status: "want",
  episodes: [
    catalogEpisode(101, 1, 1, "Pilot"),
    catalogEpisode(102, 1, 2, "Diversity Day"),
    catalogEpisode(201, 2, 1, "The Dundies"),
  ],
  cover: POSTER,
  takenAt: ADDED_AT,
};

const CAMUS: NewBook = {
  openLibraryWorkKey: "OL1230613W",
  openLibraryEditionKey: "OL58707091M",
  title: "L’étranger",
  authors: ["Albert Camus"],
  language: "french",
  pageCount: 194,
  status: "want",
  finishedOn: null,
  cover: POSTER,
};

function viewingOf(
  episodeId: number,
  dayOfMonth: number,
  overrides: Partial<ViewingDetails> = {},
): ViewingDetails {
  return {
    episodeId,
    day: day(dayOfMonth),
    audioLanguage: "english",
    subtitles: "english",
    ...overrides,
  };
}

function snapshotOf(
  episodes: readonly CatalogEpisode[],
  overrides: Partial<CatalogSnapshot> = {},
): CatalogSnapshot {
  return {
    tvmazeId: 526,
    name: "The Office",
    premiered: THE_OFFICE.premiered,
    ended: THE_OFFICE.ended,
    network: "NBC",
    tvmazeUrl: THE_OFFICE.tvmazeUrl,
    episodes,
    cover: null,
    takenAt: REFRESHED_AT,
    ...overrides,
  };
}

async function coverCount(): Promise<number> {
  return prisma.learningCover.count();
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaSeriesRepository", () => {
  it("stores a series with all its episodes and its poster", async () => {
    const added = await series.add(THE_OFFICE);

    expect(added).toMatchObject({
      tvmazeId: 526,
      name: "The Office",
      premiered: THE_OFFICE.premiered,
      ended: THE_OFFICE.ended,
      network: "NBC",
      status: "want",
      refreshedAt: ADDED_AT,
      viewings: [],
    });
    expect(added.episodes.map((episode) => episode.title).sort()).toEqual([
      "Diversity Day",
      "Pilot",
      "The Dundies",
    ]);
    expect(added.coverId).not.toBeNull();
    expect(await covers.find(added.coverId ?? 0)).toEqual(POSTER);
    expect(await series.find(added.id)).toEqual(added);
    expect(await series.findByTvmazeId(526)).toEqual(added);
    expect(await series.addedTvmazeIds()).toEqual([526]);
    expect(await series.list()).toEqual([added]);
  });

  it("stores a series without a poster", async () => {
    const added = await series.add({ ...THE_OFFICE, cover: null });
    expect(added.coverId).toBeNull();
    expect(await coverCount()).toBe(0);
  });

  it("refuses the same TVmaze series twice", async () => {
    await series.add(THE_OFFICE);
    await expect(series.add(THE_OFFICE)).rejects.toThrow();
  });

  it("changes the status and answers false for an unknown series", async () => {
    const added = await series.add(THE_OFFICE);
    expect(await series.setStatus(added.id, "in_progress")).toBe(true);
    expect((await series.find(added.id))?.status).toBe("in_progress");
    expect(await series.setStatus(999, "finished")).toBe(false);
    expect(await series.find(999)).toBeNull();
    expect(await series.findByTvmazeId(999)).toBeNull();
  });

  it("keeps every viewing of an episode, edits one and deletes one", async () => {
    const added = await series.add(THE_OFFICE);
    const pilot = added.episodes.find((episode) => episode.title === "Pilot");
    const dundies = added.episodes.find(
      (episode) => episode.title === "The Dundies",
    );
    const first = await series.addViewing(viewingOf(pilot?.id ?? 0, 10));
    const again = await series.addViewing(
      viewingOf(pilot?.id ?? 0, 12, { subtitles: "none" }),
    );

    expect((await series.find(added.id))?.viewings).toHaveLength(2);
    expect(await series.findViewing(again.id)).toEqual({
      seriesId: added.id,
      viewing: again,
    });

    const edited = await series.updateViewing(
      first.id,
      viewingOf(dundies?.id ?? 0, 11, {
        audioLanguage: "french",
        subtitles: "french",
      }),
    );
    expect(edited).toEqual({
      id: first.id,
      episodeId: dundies?.id,
      day: day(11),
      audioLanguage: "french",
      subtitles: "french",
    });

    expect(await series.removeViewing(again.id)).toBe(true);
    expect(await series.removeViewing(again.id)).toBe(false);
    expect(await series.findViewing(again.id)).toBeNull();
    expect(await series.updateViewing(999, viewingOf(pilot?.id ?? 0, 10))).toBe(
      null,
    );
    expect((await series.find(added.id))?.viewings).toEqual([edited]);
  });

  it("gives the viewings of every series between two days, bounds included, in day order", async () => {
    const added = await series.add(THE_OFFICE);
    const [pilot, second] = added.episodes;
    await series.addViewing(viewingOf(second?.id ?? 0, 12));
    await series.addViewing(viewingOf(pilot?.id ?? 0, 9));
    await series.addViewing(viewingOf(pilot?.id ?? 0, 10));
    await series.addViewing({
      ...viewingOf(pilot?.id ?? 0, 10),
      audioLanguage: "french",
    });
    await series.addViewing(viewingOf(second?.id ?? 0, 13));

    const viewings = await series.findViewingsBetween(day(10), day(12));

    expect(
      viewings.map((viewing) => [
        viewing.day.day,
        viewing.episodeId,
        viewing.audioLanguage,
      ]),
    ).toEqual([
      [10, pilot?.id, "english"],
      [10, pilot?.id, "french"],
      [12, second?.id, "english"],
    ]);
    expect(await series.findViewingsBetween(day(1), day(8))).toEqual([]);
  });

  it("refreshes the episode list without touching viewings", async () => {
    const added = await series.add(THE_OFFICE);
    const pilot = added.episodes.find((episode) => episode.title === "Pilot");
    const watched = await series.addViewing(viewingOf(pilot?.id ?? 0, 10));

    const refreshed = await series.refresh(
      added.id,
      snapshotOf(
        [
          catalogEpisode(102, 1, 2, "Diversity Day (extended)"),
          catalogEpisode(301, 3, 1, "Gay Witch Hunt"),
        ],
        { name: "The Office (US)", network: "Peacock" },
      ),
    );

    const stored = await series.find(added.id);
    expect(refreshed).toBe(true);
    expect(stored).toMatchObject({
      name: "The Office (US)",
      network: "Peacock",
      refreshedAt: REFRESHED_AT,
      coverId: added.coverId,
      viewings: [watched],
    });
    expect(
      stored?.episodes
        .map((episode) => [episode.season, episode.number, episode.title])
        .sort(),
    ).toEqual([
      [1, 1, "Pilot"],
      [1, 2, "Diversity Day (extended)"],
      [3, 1, "Gay Witch Hunt"],
    ]);
    expect(
      stored?.episodes.find((episode) => episode.title === "Pilot")?.id,
    ).toBe(pilot?.id);
  });

  it("replaces the poster on a refresh that brings one, and adds a missing one", async () => {
    const added = await series.add(THE_OFFICE);
    await series.refresh(
      added.id,
      snapshotOf(THE_OFFICE.episodes, { cover: NEW_POSTER }),
    );
    const stored = await series.find(added.id);

    expect(stored?.coverId).not.toBe(added.coverId);
    expect(await covers.find(stored?.coverId ?? 0)).toEqual(NEW_POSTER);
    expect(await covers.find(added.coverId ?? 0)).toBeNull();
    expect(await coverCount()).toBe(1);
    expect(await series.refresh(999, snapshotOf([]))).toBe(false);
  });

  it("is refused by the database when an episode with a viewing is deleted", async () => {
    const added = await series.add(THE_OFFICE);
    const pilot = added.episodes.find((episode) => episode.title === "Pilot");
    await series.addViewing(viewingOf(pilot?.id ?? 0, 10));

    await expect(
      prisma.learningEpisode.delete({ where: { id: pilot?.id ?? 0 } }),
    ).rejects.toThrow();
  });

  it("removes a series with its episodes, viewings and poster", async () => {
    const added = await series.add(THE_OFFICE);
    const other = await series.add({
      ...THE_OFFICE,
      tvmazeId: 431,
      name: "Friends",
      episodes: [catalogEpisode(900, 1, 1)],
    });
    await series.addViewing(viewingOf(added.episodes[0]?.id ?? 0, 10));

    expect(await series.remove(added.id)).toBe(true);
    expect(await series.remove(added.id)).toBe(false);
    expect(await series.list()).toEqual([other]);
    expect(await prisma.learningEpisode.count()).toBe(1);
    expect(await prisma.learningViewing.count()).toBe(0);
    expect(await coverCount()).toBe(1);
  });

  it("removes every series and leaves the covers of books", async () => {
    const added = await series.add(THE_OFFICE);
    await series.addViewing(viewingOf(added.episodes[0]?.id ?? 0, 10));
    const book = await books.add(CAMUS);

    await series.removeAll();

    expect(await series.list()).toEqual([]);
    expect(await coverCount()).toBe(1);
    expect(await covers.find(book.coverId ?? 0)).toEqual(POSTER);
  });
});

describe("PrismaBookRepository", () => {
  it("stores a book with its authors, keys and cover", async () => {
    const added = await books.add(CAMUS);

    expect(added).toMatchObject({
      openLibraryWorkKey: "OL1230613W",
      openLibraryEditionKey: "OL58707091M",
      title: "L’étranger",
      authors: ["Albert Camus"],
      language: "french",
      pageCount: 194,
      status: "want",
      finishedOn: null,
      marks: [],
    });
    expect(await covers.find(added.coverId ?? 0)).toEqual(POSTER);
    expect(await books.find(added.id)).toEqual(added);
    expect(await books.list()).toEqual([added]);
    expect(await books.addedWorkKeys()).toEqual(["OL1230613W"]);
  });

  it("stores a book entered by hand, without keys, page count or cover", async () => {
    const added = await books.add({
      ...CAMUS,
      openLibraryWorkKey: null,
      openLibraryEditionKey: null,
      pageCount: null,
      cover: null,
    });

    expect(added).toMatchObject({
      openLibraryWorkKey: null,
      pageCount: null,
      coverId: null,
    });
    expect(await books.addedWorkKeys()).toEqual([]);
  });

  it("keeps one page per day, in day order, and deletes one", async () => {
    const added = await books.add(CAMUS);
    await books.saveMark(added.id, { day: day(12), page: 142 });
    await books.saveMark(added.id, { day: day(3), page: 40 });
    await books.saveMark(added.id, { day: day(12), page: 150 });

    expect((await books.find(added.id))?.marks).toEqual([
      { day: day(3), page: 40 },
      { day: day(12), page: 150 },
    ]);
    expect(await books.removeMark(added.id, day(3))).toBe(true);
    expect(await books.removeMark(added.id, day(3))).toBe(false);
    expect((await books.find(added.id))?.marks).toEqual([
      { day: day(12), page: 150 },
    ]);
  });

  it("changes the description and the state", async () => {
    const added = await books.add(CAMUS);

    expect(
      await books.describe(added.id, {
        title: "L'Étranger",
        authors: ["Albert Camus", "A reader"],
        language: "english",
        pageCount: null,
      }),
    ).toBe(true);
    expect(
      await books.setState(added.id, {
        status: "finished",
        finishedOn: day(14),
      }),
    ).toBe(true);
    expect(await books.find(added.id)).toMatchObject({
      title: "L'Étranger",
      authors: ["Albert Camus", "A reader"],
      language: "english",
      pageCount: null,
      status: "finished",
      finishedOn: day(14),
    });
    expect(await books.describe(999, CAMUS)).toBe(false);
    expect(await books.setState(999, CAMUS)).toBe(false);
    expect(await books.find(999)).toBeNull();
  });

  it("replaces the cover of a book, gives one to a book without, and removes the old one", async () => {
    const withCover = await books.add(CAMUS);
    const withoutCover = await books.add({ ...CAMUS, cover: null });

    expect(await books.setCover(withCover.id, NEW_POSTER)).toBe(true);
    expect(await books.setCover(withoutCover.id, NEW_POSTER)).toBe(true);
    expect(await books.setCover(withoutCover.id + 1, NEW_POSTER)).toBe(false);

    const replaced = await books.find(withCover.id);
    const given = await books.find(withoutCover.id);
    expect(replaced?.coverId).not.toBe(withCover.coverId);
    expect(await covers.find(withCover.coverId ?? 0)).toBeNull();
    expect((await covers.find(replaced?.coverId ?? 0))?.mediaType).toBe(
      "image/png",
    );
    expect(given?.coverId).not.toBeNull();
    expect(await coverCount()).toBe(2);
  });

  it("removes a book with its progress and cover", async () => {
    const added = await books.add(CAMUS);
    await books.saveMark(added.id, { day: day(12), page: 142 });

    expect(await books.remove(added.id)).toBe(true);
    expect(await books.remove(added.id)).toBe(false);
    expect(await books.list()).toEqual([]);
    expect(await prisma.learningReadingProgress.count()).toBe(0);
    expect(await coverCount()).toBe(0);
  });

  it("removes every book and leaves the posters of series", async () => {
    await books.add(CAMUS);
    const show = await series.add(THE_OFFICE);

    await books.removeAll();

    expect(await books.list()).toEqual([]);
    expect(await covers.find(show.coverId ?? 0)).toEqual(POSTER);
    expect(await coverCount()).toBe(1);
  });
});

describe("PrismaCoverRepository", () => {
  it("answers nothing for an unknown cover", async () => {
    expect(await covers.find(12345)).toBeNull();
  });
});
