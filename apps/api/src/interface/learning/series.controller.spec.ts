import {
  type SeriesDetail,
  seriesDetailSchema,
  seriesListResponseSchema,
  seriesSearchResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  catalogFixture,
  imageReply,
  jsonReply,
} from "../../../test/fake-catalog-server.js";
import {
  type LearningTestApi,
  POSTER_BYTES,
  SMALL_POSTER_BYTES,
  THE_OFFICE_POSTER_URL,
  THE_OFFICE_SMALL_POSTER_URL,
  THE_OFFICE_SHOW_URL,
  THE_OFFICE_TVMAZE_ID,
  errorOf,
  startLearningTestApi,
} from "../../../test/learning-test-api.js";
import { parseBody } from "../../../test/response-body.js";
import {
  FOREIGN_EPISODE_MESSAGE,
  NO_NEXT_EPISODE_MESSAGE,
} from "../../application/learning/manage-viewings.js";
import { CATALOG_UNAVAILABLE_MESSAGE } from "../validation/api-exception.filter.js";
import { COVER_CACHE_CONTROL } from "./learning-day.controller.js";
import { SERIES_ALREADY_ADDED_MESSAGE } from "./series.controller.js";

const NOW = new Date("2026-11-14T10:00:00Z");
const TODAY = "2026-11-14";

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

async function addTheOffice(): Promise<SeriesDetail> {
  const response = await request(server())
    .post("/api/learning/series")
    .send({ tvmazeId: THE_OFFICE_TVMAZE_ID })
    .expect(201);
  return parseBody(response, seriesDetailSchema);
}

async function markNext(
  seriesId: number,
  body: Record<string, unknown> = {},
): Promise<SeriesDetail> {
  const response = await request(server())
    .post(`/api/learning/series/${String(seriesId)}/viewings/next`)
    .send(body)
    .expect(201);
  return parseBody(response, seriesDetailSchema);
}

async function markEpisode(
  seriesId: number,
  body: Record<string, unknown>,
): Promise<SeriesDetail> {
  const response = await request(server())
    .post(`/api/learning/series/${String(seriesId)}/viewings`)
    .send(body)
    .expect(201);
  return parseBody(response, seriesDetailSchema);
}

async function detailOf(seriesId: number): Promise<SeriesDetail> {
  const response = await request(server())
    .get(`/api/learning/series/${String(seriesId)}`)
    .expect(200);
  return parseBody(response, seriesDetailSchema);
}

function episodeId(detail: SeriesDetail, season: number, number: number) {
  const episode = detail.seasons
    .find((candidate) => candidate.number === season)
    ?.episodes.find((candidate) => candidate.number === number);
  if (episode === undefined) {
    throw new Error(`No episode S${String(season)} E${String(number)}`);
  }
  return episode.id;
}

function position(detail: SeriesDetail): string | null {
  const next = detail.progress.next;
  return next === null
    ? null
    : `S${String(next.season)} E${String(next.number)}`;
}

describe("GET /api/learning/series/search", () => {
  it("finds a series by a part of its name, with years and broadcaster", async () => {
    const response = await request(server())
      .get("/api/learning/series/search?q=the%20office")
      .expect(200);

    const { results } = parseBody(response, seriesSearchResponseSchema);
    expect(results[0]).toEqual({
      tvmazeId: 526,
      name: "The Office",
      premieredYear: 2005,
      endedYear: 2013,
      network: "NBC",
      added: false,
    });
    expect(
      results.filter((result) => result.name === "The Office"),
    ).toHaveLength(5);
  });

  it("marks the series already in the library", async () => {
    await addTheOffice();

    const response = await request(server())
      .get("/api/learning/series/search?q=the%20office")
      .expect(200);

    const { results } = parseBody(response, seriesSearchResponseSchema);
    expect(results.filter((result) => result.added)).toEqual([
      expect.objectContaining({ tvmazeId: 526 }),
    ]);
  });

  it("refuses a text of one character", async () => {
    const response = await request(server())
      .get("/api/learning/series/search?q=t")
      .expect(400);
    expect(errorOf(response).issues[0]?.path).toBe("q");
  });

  it("answers 503 with catalog_unavailable when TVmaze cannot be reached", async () => {
    context.catalogs.networkCut = true;

    const response = await request(server())
      .get("/api/learning/series/search?q=friends")
      .expect(503);

    expect(errorOf(response)).toEqual({
      code: "catalog_unavailable",
      message: CATALOG_UNAVAILABLE_MESSAGE,
      issues: [],
    });
  });
});

describe("POST /api/learning/series", () => {
  it("stores the series with all its seasons, episodes and poster", async () => {
    const added = await addTheOffice();

    expect(added).toMatchObject({
      name: "The Office",
      premieredYear: 2005,
      endedYear: 2013,
      network: "NBC",
      status: "want",
      tvmazeUrl: "https://www.tvmaze.com/shows/526/the-office",
      refreshedAt: NOW.toISOString(),
      viewings: [],
      viewingDefaults: { audioLanguage: "english", subtitles: "english" },
      progress: {
        episodeCount: 202,
        watchedEpisodes: 0,
        viewingCount: 0,
        latest: null,
        next: { season: 1, number: 1, title: "Pilot" },
      },
    });
    expect(added.seasons.map((season) => season.episodes.length)).toEqual([
      6, 22, 25, 19, 28, 26, 27, 24, 25,
    ]);
    expect(added.seasons[0]?.episodes[0]).toMatchObject({
      number: 1,
      title: "Pilot",
      airDate: "2005-03-24",
      viewingCount: 0,
    });
    expect(added.coverUrl).toBe("/api/learning/covers/1");
  });

  it("serves the stored poster with a long cache lifetime", async () => {
    const added = await addTheOffice();

    const response = await request(server())
      .get(added.coverUrl ?? "")
      .buffer(true)
      .parse((incoming, done) => {
        const chunks: Buffer[] = [];
        incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
        incoming.on("end", () => {
          done(null, Buffer.concat(chunks));
        });
      })
      .expect(200);

    expect(response.headers["content-type"]).toBe("image/jpeg");
    expect(response.headers["cache-control"]).toBe(COVER_CACHE_CONTROL);
    expect(new Uint8Array(response.body as Buffer)).toEqual(POSTER_BYTES);
  });

  it("stores the larger image of TVmaze, not the 210 × 295 one", async () => {
    context.catalogs.on(
      THE_OFFICE_SMALL_POSTER_URL,
      imageReply(SMALL_POSTER_BYTES),
    );

    await addTheOffice();

    expect((await context.store.covers.find(1))?.content).toEqual(POSTER_BYTES);
    expect(context.catalogs.requestedUrls()).toContain(THE_OFFICE_POSTER_URL);
    expect(context.catalogs.requestedUrls()).not.toContain(
      THE_OFFICE_SMALL_POSTER_URL,
    );
  });

  it("falls back to the smaller image when the larger one cannot be fetched", async () => {
    context.catalogs
      .on(THE_OFFICE_POSTER_URL, "timeout")
      .on(THE_OFFICE_SMALL_POSTER_URL, imageReply(SMALL_POSTER_BYTES));

    await addTheOffice();

    expect((await context.store.covers.find(1))?.content).toEqual(
      SMALL_POSTER_BYTES,
    );
  });

  it("stores the series without a poster when no image can be fetched", async () => {
    context.catalogs
      .on(THE_OFFICE_POSTER_URL, "timeout")
      .on(THE_OFFICE_SMALL_POSTER_URL, "timeout");

    expect((await addTheOffice()).coverUrl).toBeNull();
  });

  it("refuses a series already in the library with 409", async () => {
    await addTheOffice();

    const response = await request(server())
      .post("/api/learning/series")
      .send({ tvmazeId: THE_OFFICE_TVMAZE_ID })
      .expect(409);

    expect(errorOf(response)).toMatchObject({
      code: "conflict",
      message: SERIES_ALREADY_ADDED_MESSAGE,
    });
  });

  it("answers 404 for a show TVmaze does not know and 400 for a malformed identifier", async () => {
    await request(server())
      .post("/api/learning/series")
      .send({ tvmazeId: 999999999 })
      .expect(404);
    await request(server())
      .post("/api/learning/series")
      .send({ tvmazeId: "526" })
      .expect(400);
  });

  it("stores nothing and answers 503 when TVmaze cannot be reached", async () => {
    context.catalogs.networkCut = true;

    await request(server())
      .post("/api/learning/series")
      .send({ tvmazeId: THE_OFFICE_TVMAZE_ID })
      .expect(503);

    const list = await request(server())
      .get("/api/learning/series")
      .expect(200);
    expect(parseBody(list, seriesListResponseSchema).series).toEqual([]);
  });
});

describe("mark next episode watched", () => {
  it("records the episodes one after the other, on the log day, in English with English subtitles", async () => {
    const { id } = await addTheOffice();

    await markNext(id);
    await markNext(id);
    const detail = await markNext(id);

    expect(
      [...detail.viewings]
        .reverse()
        .map((viewing) => [viewing.season, viewing.number, viewing.day]),
    ).toEqual([
      [1, 1, TODAY],
      [1, 2, TODAY],
      [1, 3, TODAY],
    ]);
    expect(detail.viewings[0]).toMatchObject({
      title: "Health Care",
      audioLanguage: "english",
      subtitles: "english",
    });
    expect(detail.progress).toMatchObject({
      watchedEpisodes: 3,
      viewingCount: 3,
      latest: { season: 1, number: 3, seasonEpisodeCount: 6 },
      next: { season: 1, number: 4 },
    });
  });

  it("moves a wanted series to watching at the first viewing and never finishes it", async () => {
    const { id } = await addTheOffice();
    expect((await markNext(id)).status).toBe("in_progress");

    await request(server())
      .put(`/api/learning/series/${String(id)}`)
      .send({ status: "dropped" })
      .expect(200);
    expect((await markNext(id)).status).toBe("dropped");
  });

  it("gives a viewing before 05:00 to the previous day", async () => {
    const { id } = await addTheOffice();

    context.clock.moveTo(new Date("2026-11-15T03:59:00Z"));
    const beforeFive = await markNext(id);
    context.clock.moveTo(new Date("2026-11-15T04:00:00Z"));
    const atFive = await markNext(id);

    expect(beforeFive.viewings[0]?.day).toBe("2026-11-14");
    expect(atFive.viewings[0]?.day).toBe("2026-11-15");
  });

  it("records the day and languages it is given", async () => {
    const { id } = await addTheOffice();

    const detail = await markNext(id, {
      day: "2026-11-10",
      audioLanguage: "french",
      subtitles: "none",
    });

    expect(detail.viewings[0]).toMatchObject({
      day: "2026-11-10",
      audioLanguage: "french",
      subtitles: "none",
    });
  });

  it("uses the languages of the previous viewing of the series by default", async () => {
    const { id } = await addTheOffice();
    await markNext(id, { audioLanguage: "french", subtitles: "none" });

    const detail = await markNext(id);

    expect(detail.viewingDefaults).toEqual({
      audioLanguage: "french",
      subtitles: "none",
    });
    expect(detail.viewings[0]).toMatchObject({
      number: 2,
      audioLanguage: "french",
      subtitles: "none",
    });
  });

  it("goes on with the next season after the last episode of a season", async () => {
    const added = await addTheOffice();
    const detail = await markEpisode(added.id, {
      episodeId: episodeId(added, 1, 6),
    });

    expect(detail.progress.latest).toEqual({
      season: 1,
      number: 6,
      seasonEpisodeCount: 6,
    });
    expect(position(detail)).toBe("S2 E1");
    expect(position(await markNext(added.id))).toBe("S2 E2");
  });

  it("has nothing to mark after the last episode of the series", async () => {
    const added = await addTheOffice();
    const detail = await markEpisode(added.id, {
      episodeId: episodeId(added, 9, 25),
    });
    expect(detail.progress.next).toBeNull();

    const response = await request(server())
      .post(`/api/learning/series/${String(added.id)}/viewings/next`)
      .send({})
      .expect(400);
    expect(errorOf(response).issues).toEqual([
      { path: "episodeId", message: NO_NEXT_EPISODE_MESSAGE },
    ]);
  });

  it("refuses a day in the future and answers 404 for an unknown series", async () => {
    const { id } = await addTheOffice();

    const response = await request(server())
      .post(`/api/learning/series/${String(id)}/viewings/next`)
      .send({ day: "2026-11-15" })
      .expect(400);
    expect(errorOf(response).issues[0]?.path).toBe("day");
    await request(server())
      .post("/api/learning/series/99/viewings/next")
      .send({})
      .expect(404);
  });
});

describe("rewatching", () => {
  it("keeps every viewing of an episode and restarts the next episode from the latest viewing", async () => {
    const added = await addTheOffice();
    await markNext(added.id, { day: "2026-11-10" });
    await markNext(added.id, { day: "2026-11-11" });
    await markNext(added.id, { day: "2026-11-12" });

    const detail = await markEpisode(added.id, {
      episodeId: episodeId(added, 1, 1),
      day: "2026-11-13",
    });

    expect(detail.seasons[0]?.episodes[0]?.viewingCount).toBe(2);
    expect(detail.progress).toMatchObject({
      episodeCount: 202,
      watchedEpisodes: 3,
      viewingCount: 4,
      latest: { season: 1, number: 1 },
    });
    expect(position(detail)).toBe("S1 E2");
    expect((await markNext(added.id)).progress.viewingCount).toBe(5);
  });

  it("refuses the episode of another series", async () => {
    const { id } = await addTheOffice();

    const response = await request(server())
      .post(`/api/learning/series/${String(id)}/viewings`)
      .send({ episodeId: 99999 })
      .expect(400);

    expect(errorOf(response).issues).toEqual([
      { path: "episodeId", message: FOREIGN_EPISODE_MESSAGE },
    ]);
  });
});

describe("editing and deleting a viewing", () => {
  it("changes the episode, the day and the languages", async () => {
    const added = await addTheOffice();
    const watched = await markNext(added.id);
    const viewingId = watched.viewings[0]?.id ?? 0;

    const response = await request(server())
      .put(`/api/learning/viewings/${String(viewingId)}`)
      .send({
        episodeId: episodeId(added, 2, 3),
        day: "2026-11-09",
        audioLanguage: "french",
        subtitles: "french",
      })
      .expect(200);

    const detail = parseBody(response, seriesDetailSchema);
    expect(detail.viewings).toEqual([
      {
        id: viewingId,
        episodeId: episodeId(added, 2, 3),
        season: 2,
        number: 3,
        title: "Office Olympics",
        day: "2026-11-09",
        audioLanguage: "french",
        subtitles: "french",
      },
    ]);
    expect(position(detail)).toBe("S2 E4");
  });

  it("refuses a foreign episode or a future day and answers 404 for an unknown viewing", async () => {
    const added = await addTheOffice();
    const watched = await markNext(added.id);
    const viewingId = watched.viewings[0]?.id ?? 0;
    const correction = {
      episodeId: episodeId(added, 1, 1),
      day: TODAY,
      audioLanguage: "english",
      subtitles: "english",
    };

    await request(server())
      .put(`/api/learning/viewings/${String(viewingId)}`)
      .send({ ...correction, episodeId: 99999 })
      .expect(400);
    await request(server())
      .put(`/api/learning/viewings/${String(viewingId)}`)
      .send({ ...correction, day: "2026-11-15" })
      .expect(400);
    await request(server())
      .put("/api/learning/viewings/999")
      .send(correction)
      .expect(404);
  });

  it("deletes a viewing, and the progress follows", async () => {
    const added = await addTheOffice();
    await markNext(added.id);
    const watched = await markNext(added.id);
    const latestId = watched.viewings[0]?.id ?? 0;

    await request(server())
      .delete(`/api/learning/viewings/${String(latestId)}`)
      .expect(204);
    await request(server())
      .delete(`/api/learning/viewings/${String(latestId)}`)
      .expect(404);

    const detail = await detailOf(added.id);
    expect(detail.progress).toMatchObject({
      watchedEpisodes: 1,
      viewingCount: 1,
    });
    expect(position(detail)).toBe("S1 E2");
  });
});

describe("status, refresh and removal of a series", () => {
  it("changes the status and lists the library with its progress", async () => {
    const { id } = await addTheOffice();
    await markNext(id);

    await request(server())
      .put(`/api/learning/series/${String(id)}`)
      .send({ status: "finished" })
      .expect(200);
    const list = await request(server())
      .get("/api/learning/series")
      .expect(200);

    expect(parseBody(list, seriesListResponseSchema).series).toEqual([
      expect.objectContaining({
        id,
        name: "The Office",
        status: "finished",
        coverUrl: "/api/learning/covers/1",
        progress: expect.objectContaining({
          episodeCount: 202,
          watchedEpisodes: 1,
          viewingCount: 1,
        }) as unknown,
      }),
    ]);
    await request(server())
      .put("/api/learning/series/99")
      .send({ status: "finished" })
      .expect(404);
    await request(server())
      .put(`/api/learning/series/${String(id)}`)
      .send({ status: "paused" })
      .expect(400);
    await request(server()).get("/api/learning/series/99").expect(404);
  });

  it("refreshes the episode list from TVmaze without touching viewings", async () => {
    const added = await addTheOffice();
    await markNext(added.id);
    const recorded = catalogFixture("tvmaze-show-the-office") as {
      _embedded: { episodes: Record<string, unknown>[] };
    };
    context.catalogs.on(
      THE_OFFICE_SHOW_URL,
      jsonReply({
        ...recorded,
        _embedded: {
          episodes: [
            ...recorded._embedded.episodes,
            {
              id: 9000001,
              name: "The Reunion",
              season: 10,
              number: 1,
              type: "regular",
              airdate: "2026-11-01",
            },
          ],
        },
      }),
    );
    context.clock.moveTo(new Date("2026-11-14T12:00:00Z"));

    const response = await request(server())
      .post(`/api/learning/series/${String(added.id)}/refresh`)
      .expect(200);

    const detail = parseBody(response, seriesDetailSchema);
    expect(detail.refreshedAt).toBe("2026-11-14T12:00:00.000Z");
    expect(detail.seasons.at(-1)).toEqual({
      number: 10,
      wordCount: 0,
      episodes: [
        {
          id: expect.any(Number) as number,
          number: 1,
          title: "The Reunion",
          airDate: "2026-11-01",
          viewingCount: 0,
          words: [],
        },
      ],
    });
    expect(detail.progress).toMatchObject({
      episodeCount: 203,
      viewingCount: 1,
    });
    expect(detail.viewings).toHaveLength(1);
    expect(episodeId(detail, 1, 1)).toBe(episodeId(added, 1, 1));
  });

  it("replaces a small poster by the larger image on a refresh", async () => {
    context.catalogs
      .on(THE_OFFICE_POSTER_URL, "timeout")
      .on(THE_OFFICE_SMALL_POSTER_URL, imageReply(SMALL_POSTER_BYTES));
    const added = await addTheOffice();
    context.catalogs.on(THE_OFFICE_POSTER_URL, imageReply(POSTER_BYTES));

    const response = await request(server())
      .post(`/api/learning/series/${String(added.id)}/refresh`)
      .expect(200);

    const refreshed = parseBody(response, seriesDetailSchema);
    expect(refreshed.coverUrl).not.toBe(added.coverUrl);
    expect(context.store.covers.count()).toBe(1);
    const stored = await request(server())
      .get(refreshed.coverUrl ?? "")
      .buffer(true)
      .parse((incoming, done) => {
        const chunks: Buffer[] = [];
        incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
        incoming.on("end", () => {
          done(null, Buffer.concat(chunks));
        });
      })
      .expect(200);
    expect(new Uint8Array(stored.body as Buffer)).toEqual(POSTER_BYTES);
  });

  it("leaves the series as it is when a refresh cannot reach TVmaze", async () => {
    const added = await addTheOffice();
    context.catalogs.networkCut = true;

    const response = await request(server())
      .post(`/api/learning/series/${String(added.id)}/refresh`)
      .expect(503);

    expect(errorOf(response).code).toBe("catalog_unavailable");
    expect(await detailOf(added.id)).toEqual(added);
    await request(server()).post("/api/learning/series/99/refresh").expect(404);
  });

  it("removes a series with its episodes, viewings and poster", async () => {
    const added = await addTheOffice();
    await markNext(added.id);

    await request(server())
      .delete(`/api/learning/series/${String(added.id)}`)
      .expect(204);

    await request(server())
      .get(`/api/learning/series/${String(added.id)}`)
      .expect(404);
    await request(server())
      .get(added.coverUrl ?? "")
      .expect(404);
    expect(context.store.series.viewingCount()).toBe(0);
    expect(context.store.covers.count()).toBe(0);
    await request(server())
      .delete(`/api/learning/series/${String(added.id)}`)
      .expect(404);
  });
});
