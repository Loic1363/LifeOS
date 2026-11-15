import { describe, expect, it } from "vitest";
import {
  FakeCatalogServer,
  catalogFixture,
  imageReply,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import {
  type BookCatalog,
  CatalogUnavailableError,
} from "../../application/learning/catalogs.js";
import type { LearningLanguage } from "../../domain/learning/learning-values.js";
import {
  OPEN_LIBRARY_API_URL,
  OPEN_LIBRARY_COVERS_URL,
  OPEN_LIBRARY_IDENTIFIED_PAUSE_MILLISECONDS,
  OPEN_LIBRARY_PAUSE_MILLISECONDS,
  createBookCatalog,
  openLibraryUserAgent,
} from "./create-catalogs.js";
import {
  BOOK_SEARCH_FIELDS,
  BOOK_SEARCH_LIMIT,
  WORK_EDITIONS_LIMIT,
} from "./open-library-client.js";

const CONTACT = "contact-given-by-the-owner";
const COVER = new Uint8Array([255, 216, 255, 224, 9, 9]);

function searchUrl(sent: string, language: LearningLanguage): string {
  const parameters = new URLSearchParams({
    q: sent,
    lang: language === "french" ? "fr" : "en",
    limit: String(BOOK_SEARCH_LIMIT),
    fields: BOOK_SEARCH_FIELDS,
  });
  return `${OPEN_LIBRARY_API_URL}/search.json?${parameters.toString()}`;
}

function editionUrl(key: string): string {
  return `${OPEN_LIBRARY_API_URL}/books/${key}.json`;
}

function coverUrl(coverId: number): string {
  return `${OPEN_LIBRARY_COVERS_URL}/b/id/${String(coverId)}-L.jpg?default=false`;
}

function editionsUrl(workKey: string): string {
  return `${OPEN_LIBRARY_API_URL}/works/${workKey}/editions.json?limit=${String(WORK_EDITIONS_LIMIT)}`;
}

interface Harness {
  readonly server: FakeCatalogServer;
  readonly catalog: BookCatalog;
  readonly pauses: number[];
}

function harness(contact: string | null = null): Harness {
  const server = new FakeCatalogServer();
  const pauses: number[] = [];
  const catalog = createBookCatalog({
    openLibraryContact: contact,
    fetch: server.fetch,
    pause: (milliseconds) => {
      pauses.push(milliseconds);
      return Promise.resolve();
    },
    now: () => 1_000_000,
  });
  return { server, catalog, pauses };
}

async function failureOf(action: Promise<unknown>): Promise<unknown> {
  try {
    await action;
  } catch (error) {
    return error;
  }
  return undefined;
}

describe("Open Library search", () => {
  it("prefers the French edition of a recorded work and maps its fields", async () => {
    const { server, catalog } = harness();
    server.on(
      searchUrl("atomic (habits OR habits*)", "french"),
      jsonReply(catalogFixture("open-library-search-atomic-habits-french")),
    );

    const results = await catalog.search("atomic habits", "french");

    expect(results).toHaveLength(8);
    expect(results[0]).toEqual({
      workKey: "OL17930368W",
      editionKey: "OL39107844M",
      title: "Un rien peut tout changer !",
      authors: ["James Clear"],
      firstPublishYear: 2016,
      language: "french",
      pageCount: 322,
      coverId: 12824693,
    });
  });

  it("gives the English edition when English is preferred", async () => {
    const { server, catalog } = harness();
    server.on(
      searchUrl("atomic (habits OR habits*)", "english"),
      jsonReply(catalogFixture("open-library-search-atomic-habits-english")),
    );

    const [first] = await catalog.search("atomic habits", "english");

    expect(first).toMatchObject({
      editionKey: "OL27918581M",
      title: "Atomic Habits",
      language: "english",
      coverId: 15267567,
    });
  });

  it("keeps a recent French novel that has no cover, language or page count", async () => {
    const { server, catalog } = harness();
    server.on(
      searchUrl("veiller sur (elle OR elle*)", "french"),
      jsonReply(catalogFixture("open-library-search-veiller-sur-elle")),
    );

    const [first] = await catalog.search("veiller sur elle", "french");

    expect(first).toEqual({
      workKey: "OL44097765W",
      editionKey: "OL60315412M",
      title: "Veiller Sur Elle",
      authors: ["Jean-Baptiste Andrea"],
      firstPublishYear: 2023,
      language: null,
      pageCount: null,
      coverId: null,
    });
  });

  it("sends a last word with an apostrophe as typed", async () => {
    const { server, catalog } = harness();
    server.on(
      searchUrl("l'étranger", "french"),
      jsonReply(catalogFixture("open-library-search-etranger")),
    );

    const [first] = await catalog.search("l'étranger", "french");

    expect(first).toMatchObject({
      workKey: "OL1230613W",
      title: "L’étranger",
      authors: ["Albert Camus"],
      language: "french",
      pageCount: 143,
    });
  });

  it("caches a search per language", async () => {
    const { server, catalog } = harness();
    server
      .on(
        searchUrl("atomic (habits OR habits*)", "french"),
        jsonReply(catalogFixture("open-library-search-atomic-habits-french")),
      )
      .on(
        searchUrl("atomic (habits OR habits*)", "english"),
        jsonReply(catalogFixture("open-library-search-atomic-habits-english")),
      );

    await catalog.search("atomic habits", "french");
    await catalog.search("Atomic  Habits", "french");
    await catalog.search("atomic habits", "english");

    expect(server.requests).toHaveLength(2);
  });

  it.each([
    [
      "the network is cut",
      (server: FakeCatalogServer) => {
        server.networkCut = true;
      },
      "unreachable",
    ],
    [
      "the answer is too slow",
      (server: FakeCatalogServer) => {
        server.on(searchUrl("(camus OR camus*)", "french"), "timeout");
      },
      "unreachable",
    ],
    [
      "Open Library limits the rate",
      (server: FakeCatalogServer) => {
        server.on(searchUrl("(camus OR camus*)", "french"), textReply("", 429));
      },
      "rate_limited",
    ],
    [
      "the body has no result list",
      (server: FakeCatalogServer) => {
        server.on(
          searchUrl("(camus OR camus*)", "french"),
          jsonReply({ numFound: 3 }),
        );
      },
      "unexpected_response",
    ],
  ] as const)(
    "reports the catalog as unavailable when %s",
    async (_case, arrange, failure) => {
      const { server, catalog } = harness();
      arrange(server);

      const error = await failureOf(catalog.search("camus", "french"));

      expect(error).toBeInstanceOf(CatalogUnavailableError);
      expect(error).toMatchObject({ catalog: "open_library", failure });
    },
  );
});

describe("Open Library edition", () => {
  it("reads the page count of a recorded edition that has one", async () => {
    const { server, catalog } = harness();
    server.on(
      editionUrl("OL27918581M"),
      jsonReply(catalogFixture("open-library-edition-with-pages")),
    );

    expect(await catalog.editionPageCount("OL27918581M")).toBe(320);
  });

  it("answers nothing for an edition without a page count or unknown", async () => {
    const { server, catalog } = harness();
    server
      .on(
        editionUrl("OL39107844M"),
        jsonReply(catalogFixture("open-library-edition-without-pages")),
      )
      .on(
        editionUrl("OL1M"),
        jsonReply(catalogFixture("open-library-edition-missing"), 404),
      );

    expect(await catalog.editionPageCount("OL39107844M")).toBeNull();
    expect(await catalog.editionPageCount("OL1M")).toBeNull();
  });

  it("reports the catalog as unavailable without network", async () => {
    const { server, catalog } = harness();
    server.networkCut = true;

    expect(await failureOf(catalog.editionPageCount("OL1M"))).toMatchObject({
      failure: "unreachable",
    });
  });
});

describe("Open Library cover", () => {
  it("asks for the large cover by its identifier, refusing the blank image", async () => {
    const { server, catalog } = harness();
    server.on(coverUrl(12824693), imageReply(COVER));

    expect(await catalog.cover(12824693)).toEqual({
      mediaType: "image/jpeg",
      content: COVER,
    });
  });

  it("returns nothing for a missing cover or without network", async () => {
    const { server, catalog } = harness();
    server.on(coverUrl(999999999), textReply("", 404));
    expect(await catalog.cover(999999999)).toBeNull();

    server.networkCut = true;
    expect(await catalog.cover(12824693)).toBeNull();
  });
});

describe("Open Library identification", () => {
  it("sends only the application name and waits a second without a contact", async () => {
    const { server, catalog, pauses } = harness();
    server.on(editionUrl("OL1M"), jsonReply({}));

    await catalog.editionPageCount("OL1M");
    await catalog.editionPageCount("OL1M");

    expect(server.requests.map((request) => request.userAgent)).toEqual([
      "LifeOS",
      "LifeOS",
    ]);
    expect(pauses).toEqual([OPEN_LIBRARY_PAUSE_MILLISECONDS]);
  });

  it("adds the contact and waits a third of a second when one is configured", async () => {
    const { server, catalog, pauses } = harness(CONTACT);
    server.on(editionUrl("OL1M"), jsonReply({}));

    await catalog.editionPageCount("OL1M");
    await catalog.editionPageCount("OL1M");

    expect(server.requests[0]?.userAgent).toBe(`LifeOS (${CONTACT})`);
    expect(pauses).toEqual([OPEN_LIBRARY_IDENTIFIED_PAUSE_MILLISECONDS]);
    expect(openLibraryUserAgent(null)).toBe("LifeOS");
  });
});

describe("Open Library whole words", () => {
  it("still finds a complete title, which a bare prefix would miss", async () => {
    const { server, catalog } = harness();
    server.on(
      searchUrl("la plus secrète mémoire des (hommes OR hommes*)", "french"),
      jsonReply({
        docs: [
          {
            key: "/works/OL24607185W",
            title: "La plus secrète mémoire des hommes",
            author_name: ["Mohamed Mbougar Sarr"],
          },
        ],
      }),
    );

    const [first] = await catalog.search(
      "la plus secrète mémoire des hommes",
      "french",
    );

    expect(first).toMatchObject({
      workKey: "OL24607185W",
      title: "La plus secrète mémoire des hommes",
    });
  });
});

describe("Open Library editions of a work", () => {
  it("lists the covers of the recorded editions of Bird Box: one edition of five has one", async () => {
    const { server, catalog } = harness();
    server.on(
      editionsUrl("OL26500168W"),
      jsonReply(catalogFixture("open-library-work-editions")),
    );

    expect(await catalog.editionCoverIds("OL26500168W")).toEqual([12825467]);
  });

  it("keeps each cover once and leaves out the placeholders", async () => {
    const { server, catalog } = harness();
    server.on(
      editionsUrl("OL1W"),
      jsonReply({
        entries: [
          { covers: [-1, 44] },
          { covers: [44, 45] },
          { covers: "none" },
          {},
        ],
      }),
    );

    expect(await catalog.editionCoverIds("OL1W")).toEqual([44, 45]);
  });

  it("answers no cover for an unknown work and is unavailable for an unexpected body", async () => {
    const { server, catalog } = harness();
    server
      .on(editionsUrl("OL0W"), jsonReply({ error: "notfound" }, 404))
      .on(editionsUrl("OL2W"), jsonReply({ size: 0 }));

    expect(await catalog.editionCoverIds("OL0W")).toEqual([]);
    expect(await failureOf(catalog.editionCoverIds("OL2W"))).toBeInstanceOf(
      CatalogUnavailableError,
    );
  });
});
