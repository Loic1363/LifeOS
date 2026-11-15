import {
  type BookDetail,
  bookDetailSchema,
  bookListResponseSchema,
  bookSearchResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { jsonReply } from "../../../test/fake-catalog-server.js";
import {
  ATOMIC_HABITS_COVER_ID,
  ATOMIC_HABITS_EDITION,
  BIRD_BOX_EDITION_WITHOUT_COVER,
  BIRD_BOX_OTHER_EDITION_COVER_ID,
  BIRD_BOX_WORK,
  COVER_BYTES,
  OTHER_EDITION_COVER_BYTES,
  openLibraryCoverUrl,
  openLibraryEditionsUrl,
  openLibrarySearchUrl,
  type LearningTestApi,
  errorOf,
  startLearningTestApi,
} from "../../../test/learning-test-api.js";
import { parseBody } from "../../../test/response-body.js";
import { UPLOAD_BODY_MAX_BYTES } from "../configure-app.js";
import {
  COVER_FILE_MAX_BYTES,
  COVER_TOO_LARGE_MESSAGE,
  NOT_AN_IMAGE_MESSAGE,
} from "../../domain/learning/cover-file.js";

const NOW = new Date("2026-11-14T10:00:00Z");
const TODAY = "2026-11-14";

const ATOMIC_HABITS = {
  source: "open_library",
  workKey: "OL17930368W",
  editionKey: ATOMIC_HABITS_EDITION,
  coverId: ATOMIC_HABITS_COVER_ID,
  title: "Atomic Habits",
  authors: ["James Clear"],
  language: "english",
  pageCount: 322,
};

const BIRD_BOX = {
  source: "open_library",
  workKey: BIRD_BOX_WORK,
  editionKey: BIRD_BOX_EDITION_WITHOUT_COVER,
  coverId: null,
  title: "Bird Box",
  authors: ["Josh Malerman"],
  language: "english",
  pageCount: 373,
};

const PNG_FILE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
]);
const WEBP_FILE = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 36, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 9,
]);

const BY_HAND = {
  source: "manual",
  title: "Veiller sur elle",
  authors: ["Jean-Baptiste Andrea"],
  language: "french",
  pageCount: null,
};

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

async function addBook(book: Record<string, unknown>): Promise<BookDetail> {
  const response = await request(server())
    .post("/api/learning/books")
    .send(book)
    .expect(201);
  return parseBody(response, bookDetailSchema);
}

async function enterPage(
  bookId: number,
  day: string,
  page: number,
): Promise<BookDetail> {
  const response = await request(server())
    .put(`/api/learning/books/${String(bookId)}/progress/${day}`)
    .send({ page })
    .expect(200);
  return parseBody(response, bookDetailSchema);
}

function refusePage(bookId: number, day: string, page: number) {
  return request(server())
    .put(`/api/learning/books/${String(bookId)}/progress/${day}`)
    .send({ page })
    .expect(400);
}

async function update(
  book: BookDetail,
  changes: Record<string, unknown>,
  status = 200,
) {
  return request(server())
    .put(`/api/learning/books/${String(book.id)}`)
    .send({
      title: book.title,
      authors: book.authors,
      language: book.language,
      pageCount: book.pageCount,
      status: book.status,
      ...changes,
    })
    .expect(status);
}

function pagesRead(
  book: BookDetail,
): readonly (readonly [string, number, number])[] {
  return book.progress.map(
    (entry) => [entry.day, entry.page, entry.pagesRead] as const,
  );
}

async function threeDaysOfReading(): Promise<BookDetail> {
  const book = await addBook(ATOMIC_HABITS);
  await enterPage(book.id, "2026-11-03", 40);
  await enterPage(book.id, "2026-11-08", 112);
  return enterPage(book.id, "2026-11-12", 142);
}

describe("GET /api/learning/books/search", () => {
  it("finds a book and prefers the edition in the asked language", async () => {
    const response = await request(server())
      .get("/api/learning/books/search?q=atomic%20habits&language=french")
      .expect(200);

    const { results } = parseBody(response, bookSearchResponseSchema);
    expect(results[0]).toEqual({
      workKey: "OL17930368W",
      editionKey: "OL39107844M",
      title: "Un rien peut tout changer !",
      authors: ["James Clear"],
      firstPublishYear: 2016,
      language: "french",
      pageCount: 322,
      coverId: 12824693,
      added: false,
    });
  });

  it("marks the works already in the library", async () => {
    await addBook(ATOMIC_HABITS);

    const response = await request(server())
      .get("/api/learning/books/search?q=atomic%20habits&language=english")
      .expect(200);

    const { results } = parseBody(response, bookSearchResponseSchema);
    expect(results.map((result) => result.added)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it("lists the results without cover, page count and language after the others, each group in catalog order", async () => {
    const bare = (work: string, title: string) => ({
      key: `/works/${work}`,
      title,
      author_name: ["Malerman Josh"],
      editions: { docs: [{ key: `/books/${work.replace("W", "M")}`, title }] },
    });
    context.catalogs.on(
      openLibrarySearchUrl("atomic (habits OR habits*)", "en"),
      jsonReply({
        docs: [
          bare("OL27678291W", "Birdbox"),
          { ...bare("OL26500168W", "Bird Box"), cover_i: 8231856 },
          bare("OL30000001W", "Bird Box Notebook"),
          { ...bare("OL30000002W", "Malorie"), number_of_pages_median: 320 },
        ],
      }),
    );

    const response = await request(server())
      .get("/api/learning/books/search?q=atomic%20habits&language=english")
      .expect(200);

    const { results } = parseBody(response, bookSearchResponseSchema);
    expect(results.map((result) => result.title)).toEqual([
      "Bird Box",
      "Malorie",
      "Birdbox",
      "Bird Box Notebook",
    ]);
  });

  it("needs a text and a language", async () => {
    await request(server())
      .get("/api/learning/books/search?q=atomic%20habits")
      .expect(400);
    await request(server())
      .get("/api/learning/books/search?q=a&language=french")
      .expect(400);
  });

  it("answers 503 with catalog_unavailable when Open Library cannot be reached", async () => {
    context.catalogs.networkCut = true;

    const response = await request(server())
      .get("/api/learning/books/search?q=camus&language=french")
      .expect(503);

    expect(errorOf(response).code).toBe("catalog_unavailable");
  });
});

describe("POST /api/learning/books", () => {
  it("stores a book of the catalog with the page count of its edition and its cover", async () => {
    const book = await addBook(ATOMIC_HABITS);

    expect(book).toEqual({
      id: 1,
      title: "Atomic Habits",
      authors: ["James Clear"],
      language: "english",
      pageCount: 320,
      status: "want",
      coverUrl: "/api/learning/covers/1",
      currentPage: null,
      startedOn: null,
      finishedOn: null,
      openLibraryUrl: `https://openlibrary.org/books/${ATOMIC_HABITS_EDITION}`,
      progress: [],
      words: [],
      sightingCount: 0,
    });
    expect(await context.store.covers.find(1)).toEqual({
      mediaType: "image/jpeg",
      content: COVER_BYTES,
    });
  });

  it("stores the book with what the search gave when Open Library cannot be reached", async () => {
    context.catalogs.networkCut = true;

    const book = await addBook(ATOMIC_HABITS);

    expect(book).toMatchObject({ pageCount: 322, coverUrl: null });
  });

  it("takes the cover of another edition of the work when the chosen edition has none", async () => {
    const book = await addBook(BIRD_BOX);

    expect(book.coverUrl).toBe("/api/learning/covers/1");
    expect((await context.store.covers.find(1))?.content).toEqual(
      OTHER_EDITION_COVER_BYTES,
    );
    expect(context.catalogs.requestedUrls()).toContain(
      openLibraryEditionsUrl(BIRD_BOX_WORK),
    );
  });

  it("takes the cover of another edition when the cover of the chosen one cannot be fetched", async () => {
    const book = await addBook({ ...BIRD_BOX, coverId: 999 });

    expect(book.coverUrl).not.toBeNull();
    expect((await context.store.covers.find(1))?.content).toEqual(
      OTHER_EDITION_COVER_BYTES,
    );
  });

  it("does not ask for other editions when the chosen edition has its cover", async () => {
    await addBook(ATOMIC_HABITS);

    expect(
      context.catalogs
        .requestedUrls()
        .some((url) => url.includes("/editions.json")),
    ).toBe(false);
  });

  it("stores the book without a cover when no edition of the work has one", async () => {
    context.catalogs.on(
      openLibraryEditionsUrl(BIRD_BOX_WORK),
      jsonReply({ size: 1, entries: [{ key: "/books/OL1M", covers: [-1] }] }),
    );

    expect((await addBook(BIRD_BOX)).coverUrl).toBeNull();
  });

  it("stores the book without a cover when the editions or their covers cannot be fetched", async () => {
    context.catalogs.on(openLibraryEditionsUrl(BIRD_BOX_WORK), "timeout");
    expect((await addBook(BIRD_BOX)).coverUrl).toBeNull();

    context.catalogs
      .on(
        openLibraryEditionsUrl(BIRD_BOX_WORK),
        jsonReply({ entries: [{ covers: [BIRD_BOX_OTHER_EDITION_COVER_ID] }] }),
      )
      .on(openLibraryCoverUrl(BIRD_BOX_OTHER_EDITION_COVER_ID), "timeout");
    expect((await addBook(BIRD_BOX)).coverUrl).toBeNull();
  });

  it("stores a book entered by hand, without page count, cover or link", async () => {
    const book = await addBook(BY_HAND);

    expect(book).toMatchObject({
      title: "Veiller sur elle",
      authors: ["Jean-Baptiste Andrea"],
      language: "french",
      pageCount: null,
      status: "want",
      coverUrl: null,
      openLibraryUrl: null,
    });
    expect(context.catalogs.requests).toEqual([]);
  });

  it("refuses a book without a title or with an unknown language", async () => {
    await request(server())
      .post("/api/learning/books")
      .send({ ...BY_HAND, title: " " })
      .expect(400);
    await request(server())
      .post("/api/learning/books")
      .send({ ...BY_HAND, language: "german" })
      .expect(400);
  });
});

describe("reading progress", () => {
  it("derives the pages read from the previous entry and starts the book", async () => {
    const book = await threeDaysOfReading();

    expect(pagesRead(book)).toEqual([
      ["2026-11-12", 142, 30],
      ["2026-11-08", 112, 72],
      ["2026-11-03", 40, 40],
    ]);
    expect(book).toMatchObject({
      status: "in_progress",
      currentPage: 142,
      startedOn: "2026-11-03",
      finishedOn: null,
    });
  });

  it("recomputes the pages read after an edit", async () => {
    const book = await threeDaysOfReading();

    expect(pagesRead(await enterPage(book.id, "2026-11-08", 100))).toEqual([
      ["2026-11-12", 142, 42],
      ["2026-11-08", 100, 60],
      ["2026-11-03", 40, 40],
    ]);
  });

  it("recomputes the pages read after a deletion", async () => {
    const book = await threeDaysOfReading();

    const response = await request(server())
      .delete(`/api/learning/books/${String(book.id)}/progress/2026-11-08`)
      .expect(200);

    expect(pagesRead(parseBody(response, bookDetailSchema))).toEqual([
      ["2026-11-12", 142, 102],
      ["2026-11-03", 40, 40],
    ]);
    await request(server())
      .delete(`/api/learning/books/${String(book.id)}/progress/2026-11-08`)
      .expect(404);
  });

  it("moves the start date with the first entry", async () => {
    const book = await threeDaysOfReading();

    const response = await request(server())
      .delete(`/api/learning/books/${String(book.id)}/progress/2026-11-03`)
      .expect(200);

    expect(parseBody(response, bookDetailSchema).startedOn).toBe("2026-11-08");
  });

  it("refuses a page out of order with the neighbouring entry", async () => {
    const book = await threeDaysOfReading();

    const below = await refusePage(book.id, "2026-11-10", 100);
    const above = await refusePage(book.id, "2026-11-05", 120);

    expect(errorOf(below).issues).toEqual([
      {
        path: "page",
        message: "must not be below page 112, entered on 2026-11-08",
      },
    ]);
    expect(errorOf(above).issues).toEqual([
      {
        path: "page",
        message: "must not be above page 112, entered on 2026-11-08",
      },
    ]);
  });

  it("refuses a page above the page count, a day in the future and an unknown book", async () => {
    const book = await addBook(ATOMIC_HABITS);

    expect(
      errorOf(await refusePage(book.id, TODAY, 321)).issues[0]?.message,
    ).toBe("must not be above the 320 pages of the book");
    expect(
      errorOf(await refusePage(book.id, "2026-11-15", 10)).issues[0]?.path,
    ).toBe("date");
    await request(server())
      .put("/api/learning/books/99/progress/2026-11-12")
      .send({ page: 10 })
      .expect(404);
    await request(server())
      .put(`/api/learning/books/${String(book.id)}/progress/2026-11-12`)
      .send({ page: 0 })
      .expect(400);
  });

  it("takes any page for a book without a page count and never finishes it by a page", async () => {
    const book = await addBook(BY_HAND);

    const read = await enterPage(book.id, TODAY, 580);

    expect(read).toMatchObject({
      status: "in_progress",
      currentPage: 580,
      pageCount: null,
      finishedOn: null,
    });
  });
});

describe("finishing a book", () => {
  it("happens when the last page is entered, on that day", async () => {
    const book = await threeDaysOfReading();

    const finished = await enterPage(book.id, "2026-11-13", 320);

    expect(finished).toMatchObject({
      status: "finished",
      finishedOn: "2026-11-13",
      currentPage: 320,
    });
    expect(pagesRead(finished)[0]).toEqual(["2026-11-13", 320, 178]);
  });

  it("is not undone by deleting the entry that finished it", async () => {
    const book = await threeDaysOfReading();
    await enterPage(book.id, "2026-11-13", 320);

    const response = await request(server())
      .delete(`/api/learning/books/${String(book.id)}/progress/2026-11-13`)
      .expect(200);

    expect(parseBody(response, bookDetailSchema)).toMatchObject({
      status: "finished",
      finishedOn: "2026-11-13",
      currentPage: 142,
    });
  });

  it("by its status also records the last page on that day when the page count is known", async () => {
    const book = await threeDaysOfReading();

    const response = await update(book, {
      status: "finished",
      day: "2026-11-13",
    });

    const finished = parseBody(response, bookDetailSchema);
    expect(finished).toMatchObject({
      status: "finished",
      finishedOn: "2026-11-13",
    });
    expect(pagesRead(finished)[0]).toEqual(["2026-11-13", 320, 178]);
  });

  it("by its status uses the log day when no day is given", async () => {
    const book = await threeDaysOfReading();
    context.clock.moveTo(new Date("2026-11-15T02:00:00Z"));

    const response = await update(book, { status: "finished" });

    expect(parseBody(response, bookDetailSchema).finishedOn).toBe("2026-11-14");
  });

  it("by its status records no page for a book without a page count", async () => {
    const book = await addBook(BY_HAND);

    const response = await update(book, { status: "finished", day: TODAY });

    expect(parseBody(response, bookDetailSchema)).toMatchObject({
      status: "finished",
      finishedOn: TODAY,
      progress: [],
    });
  });

  it("keeps its finish date when the book is edited, and loses it when it is read again", async () => {
    const book = await threeDaysOfReading();
    const finished = parseBody(
      await update(book, { status: "finished", day: "2026-11-13" }),
      bookDetailSchema,
    );

    const renamed = parseBody(
      await update(finished, { title: "Atomic Habits (paperback)" }),
      bookDetailSchema,
    );
    const readAgain = parseBody(
      await update(renamed, { status: "in_progress" }),
      bookDetailSchema,
    );

    expect(renamed).toMatchObject({
      title: "Atomic Habits (paperback)",
      finishedOn: "2026-11-13",
    });
    expect(readAgain).toMatchObject({
      status: "in_progress",
      finishedOn: null,
    });
  });
});

describe("editing and removing a book", () => {
  it("changes the title, authors, language, page count and status", async () => {
    const book = await addBook(ATOMIC_HABITS);

    const response = await update(book, {
      title: "Un rien peut tout changer !",
      authors: ["James Clear", "A translator"],
      language: "french",
      pageCount: 352,
      status: "dropped",
    });

    expect(parseBody(response, bookDetailSchema)).toMatchObject({
      title: "Un rien peut tout changer !",
      authors: ["James Clear", "A translator"],
      language: "french",
      pageCount: 352,
      status: "dropped",
    });
  });

  it("refuses a page count below a page already entered", async () => {
    const book = await threeDaysOfReading();

    const response = await update(book, { pageCount: 141 }, 400);

    expect(errorOf(response).issues).toEqual([
      {
        path: "pageCount",
        message: "must not be below page 142, already entered",
      },
    ]);
  });

  it("lists the books with their current page and dates", async () => {
    await threeDaysOfReading();
    await addBook(BY_HAND);

    const response = await request(server())
      .get("/api/learning/books")
      .expect(200);

    expect(parseBody(response, bookListResponseSchema).books).toEqual([
      expect.objectContaining({
        title: "Atomic Habits",
        status: "in_progress",
        currentPage: 142,
        startedOn: "2026-11-03",
      }),
      expect.objectContaining({
        title: "Veiller sur elle",
        status: "want",
        currentPage: null,
      }),
    ]);
  });

  it("removes a book with its progress and cover", async () => {
    const book = await threeDaysOfReading();

    await request(server())
      .delete(`/api/learning/books/${String(book.id)}`)
      .expect(204);

    await request(server())
      .get(`/api/learning/books/${String(book.id)}`)
      .expect(404);
    await request(server())
      .get(book.coverUrl ?? "")
      .expect(404);
    expect(context.store.covers.count()).toBe(0);
    await request(server())
      .delete(`/api/learning/books/${String(book.id)}`)
      .expect(404);
    await request(server())
      .put("/api/learning/books/99")
      .send({ ...BY_HAND, source: undefined, status: "want" })
      .expect(404);
  });
});

describe("PUT /api/learning/books/:id/cover", () => {
  function upload(bookId: number, file: Buffer, contentType: string) {
    return request(server())
      .put(`/api/learning/books/${String(bookId)}/cover`)
      .set("Content-Type", contentType)
      .send(file);
  }

  it("gives a cover to a book entered by hand", async () => {
    const book = await addBook(BY_HAND);

    const response = await upload(book.id, PNG_FILE, "image/png").expect(200);

    const updated = parseBody(response, bookDetailSchema);
    expect(updated.coverUrl).toBe("/api/learning/covers/1");
    expect(await context.store.covers.find(1)).toEqual({
      mediaType: "image/png",
      content: new Uint8Array(PNG_FILE),
    });
    const served = await request(server())
      .get(updated.coverUrl ?? "")
      .expect(200);
    expect(served.headers["content-type"]).toBe("image/png");
  });

  it("replaces the cover of a catalog book, under a new address", async () => {
    const book = await addBook(ATOMIC_HABITS);

    const response = await upload(book.id, WEBP_FILE, "image/webp").expect(200);

    const updated = parseBody(response, bookDetailSchema);
    expect(updated.coverUrl).not.toBe(book.coverUrl);
    expect(context.store.covers.count()).toBe(1);
    await request(server())
      .get(book.coverUrl ?? "")
      .expect(404);
    const served = await request(server())
      .get(updated.coverUrl ?? "")
      .expect(200);
    expect(served.headers["content-type"]).toBe("image/webp");
  });

  it("trusts the bytes of the file, not the declared type", async () => {
    const book = await addBook(BY_HAND);

    await upload(book.id, PNG_FILE, "image/jpeg").expect(200);

    expect((await context.store.covers.find(1))?.mediaType).toBe("image/png");
  });

  it("refuses a file that is not a JPEG, PNG or WebP image", async () => {
    const book = await addBook(BY_HAND);

    const disguised = await upload(
      book.id,
      Buffer.from("<svg></svg>"),
      "image/png",
    ).expect(400);
    expect(errorOf(disguised).issues).toEqual([
      { path: "cover", message: NOT_AN_IMAGE_MESSAGE },
    ]);

    const asJson = await request(server())
      .put(`/api/learning/books/${String(book.id)}/cover`)
      .send({ image: "none" })
      .expect(400);
    expect(errorOf(asJson).issues[0]?.message).toBe(NOT_AN_IMAGE_MESSAGE);
    expect(context.store.covers.count()).toBe(0);
  });

  it("refuses an image above two megabytes and keeps the current cover", async () => {
    const book = await addBook(ATOMIC_HABITS);
    const heavy = Buffer.alloc(COVER_FILE_MAX_BYTES + 1);
    PNG_FILE.copy(heavy);

    const response = await upload(book.id, heavy, "image/png").expect(400);

    expect(errorOf(response).issues).toEqual([
      { path: "cover", message: COVER_TOO_LARGE_MESSAGE },
    ]);
    await request(server())
      .get(book.coverUrl ?? "")
      .expect(200);
  });

  it("refuses a body above what the API reads at all", async () => {
    const book = await addBook(BY_HAND);

    const response = await upload(
      book.id,
      Buffer.alloc(UPLOAD_BODY_MAX_BYTES + 1),
      "image/png",
    ).expect(400);

    expect(errorOf(response).code).toBe("validation_failed");
    expect(context.store.covers.count()).toBe(0);
  });

  it("answers 404 for an unknown book", async () => {
    await upload(99, PNG_FILE, "image/png").expect(404);
  });
});
