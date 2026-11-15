import {
  bookDetailSchema,
  bookListResponseSchema,
  learningDayResponseSchema,
  seriesDetailSchema,
  seriesListResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ATOMIC_HABITS_COVER_ID,
  ATOMIC_HABITS_EDITION,
  type LearningTestApi,
  THE_OFFICE_TVMAZE_ID,
  errorOf,
  startLearningTestApi,
} from "../../../test/learning-test-api.js";
import { parseBody } from "../../../test/response-body.js";

const NOW = new Date("2026-11-14T10:00:00Z");
const TODAY = "2026-11-14";
const YESTERDAY = "2026-11-13";

let context: LearningTestApi;

beforeEach(async () => {
  context = await startLearningTestApi(NOW);
});

afterEach(async () => {
  await context.api.app.close();
});

function server() {
  return context.api.server;
}

async function addTheOffice() {
  const response = await request(server())
    .post("/api/learning/series")
    .send({ tvmazeId: THE_OFFICE_TVMAZE_ID })
    .expect(201);
  return parseBody(response, seriesDetailSchema);
}

async function addAtomicHabits() {
  const response = await request(server())
    .post("/api/learning/books")
    .send({
      source: "open_library",
      workKey: "OL17930368W",
      editionKey: ATOMIC_HABITS_EDITION,
      coverId: ATOMIC_HABITS_COVER_ID,
      title: "Atomic Habits",
      authors: ["James Clear"],
      language: "english",
      pageCount: 322,
    })
    .expect(201);
  return parseBody(response, bookDetailSchema);
}

async function markNext(seriesId: number, body: Record<string, unknown>) {
  await request(server())
    .post(`/api/learning/series/${String(seriesId)}/viewings/next`)
    .send(body)
    .expect(201);
}

async function enterPage(bookId: number, day: string, page: number) {
  await request(server())
    .put(`/api/learning/books/${String(bookId)}/progress/${day}`)
    .send({ page })
    .expect(200);
}

async function learningDay(date: string) {
  const response = await request(server())
    .get(`/api/learning/days/${date}`)
    .expect(200);
  return parseBody(response, learningDayResponseSchema);
}

describe("GET /api/learning/days/:date", () => {
  it("gives the episodes and pages of the day with their totals", async () => {
    const series = await addTheOffice();
    const book = await addAtomicHabits();
    await markNext(series.id, { day: YESTERDAY });
    await markNext(series.id, { day: TODAY });
    await markNext(series.id, {
      day: TODAY,
      audioLanguage: "french",
      subtitles: "none",
    });
    await enterPage(book.id, YESTERDAY, 112);
    await enterPage(book.id, TODAY, 142);

    const day = await learningDay(TODAY);

    expect(day.date).toBe(TODAY);
    expect(
      day.viewings.map((viewing) => [
        viewing.seriesName,
        viewing.season,
        viewing.number,
        viewing.audioLanguage,
        viewing.subtitles,
      ]),
    ).toEqual([
      ["The Office", 1, 2, "english", "english"],
      ["The Office", 1, 3, "french", "none"],
    ]);
    expect(day.reading).toEqual([
      { bookId: book.id, title: "Atomic Habits", page: 142, pagesRead: 30 },
    ]);
    expect(day.totals).toEqual({
      episodes: 2,
      episodesByAudio: { english: 1, french: 1 },
      pagesRead: 30,
    });
  });

  it("offers the next episode of each watched series with the usual languages, and the books being read", async () => {
    const series = await addTheOffice();
    const book = await addAtomicHabits();
    await markNext(series.id, {
      day: YESTERDAY,
      audioLanguage: "english",
      subtitles: "french",
    });
    await enterPage(book.id, YESTERDAY, 112);

    const day = await learningDay(TODAY);

    expect(day.watching).toEqual([
      {
        seriesId: series.id,
        name: "The Office",
        next: {
          episodeId: expect.any(Number) as number,
          season: 1,
          number: 2,
          title: "Diversity Day",
        },
        defaults: { audioLanguage: "english", subtitles: "french" },
      },
    ]);
    expect(day.books).toEqual([
      {
        bookId: book.id,
        title: "Atomic Habits",
        pageCount: 320,
        pageOnDay: null,
        pageBefore: 112,
      },
    ]);
    expect(day.totals.episodes).toBe(0);
  });

  it("leaves out what is only wanted, and keeps a book finished on that day", async () => {
    await addTheOffice();
    const book = await addAtomicHabits();
    expect((await learningDay(TODAY)).watching).toEqual([]);
    expect((await learningDay(TODAY)).books).toEqual([]);

    await enterPage(book.id, TODAY, 320);

    expect((await learningDay(TODAY)).books).toEqual([
      expect.objectContaining({ pageOnDay: 320, pageBefore: null }),
    ]);
    expect((await learningDay(YESTERDAY)).books).toEqual([]);
  });

  it("is empty on a day without learning", async () => {
    expect(await learningDay(TODAY)).toEqual({
      date: TODAY,
      viewings: [],
      reading: [],
      totals: {
        episodes: 0,
        episodesByAudio: { english: 0, french: 0 },
        pagesRead: 0,
      },
      watching: [],
      books: [],
    });
  });

  it("refuses a malformed day and a day in the future", async () => {
    await request(server()).get("/api/learning/days/14-11-2026").expect(400);
    const response = await request(server())
      .get("/api/learning/days/2026-11-15")
      .expect(400);
    expect(errorOf(response).issues[0]?.path).toBe("date");
  });
});

describe("GET /api/learning/covers/:id", () => {
  it("answers 404 for an unknown cover and 400 for a malformed identifier", async () => {
    await request(server()).get("/api/learning/covers/99").expect(404);
    await request(server()).get("/api/learning/covers/abc").expect(400);
  });
});

describe("with the network cut", () => {
  it("fails both searches gracefully and still shows every added series and book with its cover", async () => {
    const series = await addTheOffice();
    const book = await addAtomicHabits();
    await markNext(series.id, { day: TODAY });
    await enterPage(book.id, TODAY, 40);
    const requestsBefore = context.catalogs.requests.length;
    context.catalogs.networkCut = true;

    const seriesSearch = await request(server())
      .get("/api/learning/series/search?q=friends")
      .expect(503);
    const bookSearch = await request(server())
      .get("/api/learning/books/search?q=camus&language=french")
      .expect(503);
    expect(errorOf(seriesSearch).code).toBe("catalog_unavailable");
    expect(errorOf(bookSearch).code).toBe("catalog_unavailable");

    const requestsAfterSearches = context.catalogs.requests.length;
    const library = await request(server())
      .get("/api/learning/series")
      .expect(200);
    const shelf = await request(server())
      .get("/api/learning/books")
      .expect(200);
    const seriesDetail = await request(server())
      .get(`/api/learning/series/${String(series.id)}`)
      .expect(200);
    const bookDetail = await request(server())
      .get(`/api/learning/books/${String(book.id)}`)
      .expect(200);
    await request(server())
      .get(series.coverUrl ?? "")
      .expect(200);
    await request(server())
      .get(book.coverUrl ?? "")
      .expect(200);
    await markNext(series.id, { day: TODAY });
    await enterPage(book.id, TODAY, 60);
    const day = await learningDay(TODAY);

    expect(parseBody(library, seriesListResponseSchema).series).toHaveLength(1);
    expect(parseBody(shelf, bookListResponseSchema).books).toHaveLength(1);
    expect(
      parseBody(seriesDetail, seriesDetailSchema).progress.episodeCount,
    ).toBe(202);
    expect(parseBody(bookDetail, bookDetailSchema).currentPage).toBe(40);
    expect(day.totals).toMatchObject({ episodes: 2, pagesRead: 60 });
    expect(requestsBefore).toBeGreaterThan(0);
    expect(context.catalogs.requests.length).toBe(requestsAfterSearches);
  });
});
