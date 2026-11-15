import { describe, expect, it } from "vitest";
import {
  FakeCatalogServer,
  catalogFixture,
  imageReply,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import {
  CatalogUnavailableError,
  type SeriesCatalog,
} from "../../application/learning/catalogs.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { IMAGE_MAX_BYTES } from "./catalog-http.js";
import {
  SEARCH_CACHE_MILLISECONDS,
  TVMAZE_API_URL,
  TVMAZE_PAUSE_MILLISECONDS,
  createSeriesCatalog,
} from "./create-catalogs.js";

const SEARCH = `${TVMAZE_API_URL}/search/shows?q=`;
const THE_OFFICE_URL = `${TVMAZE_API_URL}/shows/526?embed[]=episodes`;
const POSTER_URL =
  "https://static.tvmaze.com/uploads/images/medium_portrait/481/1204342.jpg";
const POSTER = new Uint8Array([255, 216, 255, 224, 1, 2, 3]);

interface Harness {
  readonly server: FakeCatalogServer;
  readonly catalog: SeriesCatalog;
  readonly pauses: number[];
  readonly clock: { now: number };
}

function harness(): Harness {
  const server = new FakeCatalogServer();
  const pauses: number[] = [];
  const clock = { now: 1_000_000 };
  const catalog = createSeriesCatalog({
    openLibraryContact: "contact-for-open-library-only",
    fetch: server.fetch,
    pause: (milliseconds) => {
      pauses.push(milliseconds);
      return Promise.resolve();
    },
    now: () => clock.now,
  });
  return { server, catalog, pauses, clock };
}

async function failureOf(action: Promise<unknown>): Promise<unknown> {
  try {
    await action;
  } catch (error) {
    return error;
  }
  return undefined;
}

describe("TVmaze search", () => {
  it("maps the recorded results of a whole word, with years and broadcaster", async () => {
    const { server, catalog } = harness();
    server.on(
      `${SEARCH}friends`,
      jsonReply(catalogFixture("tvmaze-search-friends")),
    );

    const results = await catalog.search("friends");

    expect(server.requestedUrls()).toEqual([`${SEARCH}friends`]);
    expect(results).toHaveLength(10);
    expect(results[0]).toEqual({
      tvmazeId: 431,
      name: "Friends",
      premiered: unsafeCalendarDate(1994, 9, 22),
      ended: unsafeCalendarDate(2004, 5, 6),
      network: "NBC",
    });
  });

  it("tells apart the shows of the same name and names a web channel as broadcaster", async () => {
    const { server, catalog } = harness();
    server
      .on(
        `${SEARCH}the%20office`,
        jsonReply(catalogFixture("tvmaze-search-the-office")),
      )
      .on(`${SEARCH}the`, jsonReply([]));

    const results = await catalog.search("the office");
    const namedTheOffice = results.filter(
      (result) => result.name === "The Office",
    );

    expect(namedTheOffice.map((result) => result.network)).toEqual([
      "NBC",
      "BBC Two",
      "Prime Video",
      "JioHotstar",
      "CBS",
    ]);
    expect(namedTheOffice[0]).toMatchObject({
      tvmazeId: 526,
      premiered: unsafeCalendarDate(2005, 3, 24),
      ended: unsafeCalendarDate(2013, 5, 16),
    });
  });

  it("also asks without an unfinished last word and lists first the names holding the typed text", async () => {
    const { server, catalog, pauses } = harness();
    server
      .on(
        `${SEARCH}breaking%20b`,
        jsonReply(catalogFixture("tvmaze-search-breaking-b")),
      )
      .on(
        `${SEARCH}breaking`,
        jsonReply(catalogFixture("tvmaze-search-breaking")),
      );

    const results = await catalog.search("breaking b");

    expect(server.requestedUrls()).toEqual([
      `${SEARCH}breaking%20b`,
      `${SEARCH}breaking`,
    ]);
    expect(pauses).toEqual([TVMAZE_PAUSE_MILLISECONDS]);
    expect(results[0]?.name).toBe("Breaking Bad");
    expect(results.length).toBeGreaterThan(1);
    expect(
      results.every((result) =>
        result.name.toLowerCase().includes("breaking b"),
      ),
    ).toBe(true);
    expect(new Set(results.map((result) => result.tvmazeId)).size).toBe(
      results.length,
    );
  });

  it("adds nothing from the shorter search when the last word is complete", async () => {
    const { server, catalog } = harness();
    server
      .on(
        `${SEARCH}the%20office`,
        jsonReply(catalogFixture("tvmaze-search-the-office")),
      )
      .on(`${SEARCH}the`, jsonReply(catalogFixture("tvmaze-search-breaking")));

    const results = await catalog.search("the office");

    expect(results).toHaveLength(10);
    expect(results.some((result) => result.name.includes("Breaking"))).toBe(
      false,
    );
  });

  it("answers the same text from its cache for ten minutes", async () => {
    const { server, catalog, clock } = harness();
    server.on(
      `${SEARCH}friends`,
      jsonReply(catalogFixture("tvmaze-search-friends")),
    );
    server.on(
      `${SEARCH}FRIENDS`,
      jsonReply(catalogFixture("tvmaze-search-friends")),
    );

    const first = await catalog.search("friends");
    clock.now += SEARCH_CACHE_MILLISECONDS - 1;
    expect(await catalog.search(" FRIENDS ")).toBe(first);
    expect(server.requests).toHaveLength(1);

    clock.now += 1;
    await catalog.search("FRIENDS");
    expect(server.requests).toHaveLength(2);
  });

  it("does not wait when the previous request is old enough", async () => {
    const { server, catalog, pauses, clock } = harness();
    server
      .on(`${SEARCH}friends`, jsonReply([]))
      .on(`${SEARCH}office`, jsonReply([]));

    await catalog.search("friends");
    clock.now += TVMAZE_PAUSE_MILLISECONDS;
    await catalog.search("office");

    expect(pauses).toEqual([]);
  });

  it("identifies itself as LifeOS and never sends the Open Library contact", async () => {
    const { server, catalog } = harness();
    server.on(`${SEARCH}friends`, jsonReply([]));

    await catalog.search("friends");

    expect(server.requests[0]).toMatchObject({
      userAgent: "LifeOS",
      accept: "application/json",
    });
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
        server.on(`${SEARCH}friends`, "timeout");
      },
      "unreachable",
    ],
    [
      "TVmaze limits the rate",
      (server: FakeCatalogServer) => {
        server.on(`${SEARCH}friends`, jsonReply({}, 429));
      },
      "rate_limited",
    ],
    [
      "TVmaze fails",
      (server: FakeCatalogServer) => {
        server.on(`${SEARCH}friends`, textReply("Bad gateway", 502));
      },
      "unreachable",
    ],
    [
      "the body is not JSON",
      (server: FakeCatalogServer) => {
        server.on(`${SEARCH}friends`, textReply("<html>"));
      },
      "unexpected_response",
    ],
    [
      "the body is not a list",
      (server: FakeCatalogServer) => {
        server.on(`${SEARCH}friends`, jsonReply({ results: [] }));
      },
      "unexpected_response",
    ],
    [
      "the request is refused",
      (server: FakeCatalogServer) => {
        server.on(`${SEARCH}friends`, jsonReply({}, 400));
      },
      "unexpected_response",
    ],
  ] as const)(
    "reports the catalog as unavailable when %s",
    async (_case, arrange, failure) => {
      const { server, catalog } = harness();
      arrange(server);

      const error = await failureOf(catalog.search("friends"));

      expect(error).toBeInstanceOf(CatalogUnavailableError);
      expect(error).toMatchObject({ catalog: "tvmaze", failure });
    },
  );

  it("does not cache a failed search", async () => {
    const { server, catalog } = harness();
    server.networkCut = true;
    await failureOf(catalog.search("friends"));

    server.networkCut = false;
    server.on(
      `${SEARCH}friends`,
      jsonReply(catalogFixture("tvmaze-search-friends")),
    );

    expect(await catalog.search("friends")).toHaveLength(10);
  });
});

describe("TVmaze show", () => {
  it("maps the recorded show with every numbered episode and leaves the special out", async () => {
    const { server, catalog } = harness();
    server.on(
      THE_OFFICE_URL,
      jsonReply(catalogFixture("tvmaze-show-the-office")),
    );

    const show = await catalog.load(526);

    expect(show).toMatchObject({
      tvmazeId: 526,
      name: "The Office",
      premiered: unsafeCalendarDate(2005, 3, 24),
      ended: unsafeCalendarDate(2013, 5, 16),
      network: "NBC",
      tvmazeUrl: "https://www.tvmaze.com/shows/526/the-office",
      imageUrls: [
        "https://static.tvmaze.com/uploads/images/original_untouched/481/1204342.jpg",
        POSTER_URL,
      ],
    });
    expect(show?.episodes).toHaveLength(202);
    expect(show?.episodes[0]).toEqual({
      tvmazeId: 47640,
      season: 1,
      number: 1,
      title: "Pilot",
      airDate: unsafeCalendarDate(2005, 3, 24),
    });
    expect(
      show?.episodes.filter((episode) => episode.season === 7),
    ).toHaveLength(27);
    expect(
      show?.episodes.some((episode) => episode.title === "Retrospective"),
    ).toBe(false);
  });

  it("answers nothing for a show TVmaze does not know", async () => {
    const { server, catalog } = harness();
    server.on(
      `${TVMAZE_API_URL}/shows/999999999?embed[]=episodes`,
      jsonReply(catalogFixture("tvmaze-show-missing"), 404),
    );

    expect(await catalog.load(999999999)).toBeNull();
  });

  it("reports the catalog as unavailable for a body that is not a show, or without network", async () => {
    const { server, catalog } = harness();
    server.on(THE_OFFICE_URL, jsonReply([]));
    expect(await failureOf(catalog.load(526))).toMatchObject({
      failure: "unexpected_response",
    });

    server.networkCut = true;
    expect(await failureOf(catalog.load(526))).toMatchObject({
      failure: "unreachable",
    });
  });
});

describe("TVmaze poster", () => {
  it("returns the image with its media type", async () => {
    const { server, catalog } = harness();
    server.on(POSTER_URL, imageReply(POSTER));

    expect(await catalog.image(POSTER_URL)).toEqual({
      mediaType: "image/jpeg",
      content: POSTER,
    });
    expect(server.requests[0]?.accept).toBe("image/*");
  });

  it("returns nothing, without failing, when the image cannot be used", async () => {
    const { server, catalog } = harness();
    server.on(POSTER_URL, textReply("<html>"));
    expect(await catalog.image(POSTER_URL)).toBeNull();

    server.on(POSTER_URL, imageReply(new Uint8Array(IMAGE_MAX_BYTES + 1)));
    expect(await catalog.image(POSTER_URL)).toBeNull();

    server.on(POSTER_URL, imageReply(new Uint8Array(0)));
    expect(await catalog.image(POSTER_URL)).toBeNull();

    server.on(POSTER_URL, "timeout");
    expect(await catalog.image(POSTER_URL)).toBeNull();

    server.networkCut = true;
    expect(await catalog.image(POSTER_URL)).toBeNull();
  });
});
