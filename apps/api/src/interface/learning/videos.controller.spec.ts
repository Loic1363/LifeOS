import {
  englishWeekSchema,
  scoreResponseSchema,
  videoDetailSchema,
  videoListResponseSchema,
  videoPreviewResponseSchema,
  wordDetailSchema,
  wordListResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import {
  type CatalogReply,
  jsonReply,
  textReply,
} from "../../../test/fake-catalog-server.js";
import {
  type LearningTestApi,
  errorOf,
  startLearningTestApi,
} from "../../../test/learning-test-api.js";
import { parseBody } from "../../../test/response-body.js";
import {
  YOUTUBE_DATA_URL,
  YOUTUBE_OEMBED_URL,
} from "../../infrastructure/youtube/create-video-sources.js";
import { videosUrl } from "../../infrastructure/youtube/youtube-data-client.js";
import { oembedUrl } from "../../infrastructure/youtube/youtube-oembed-client.js";

const NOW = new Date("2026-12-04T19:00:00Z");
const TODAY = "2026-12-04";
const YOUTUBE_ID = "aB3_dE-9xYz";
const API_KEY = "fake-youtube-key-for-the-tests";
const DATA_URL = videosUrl(YOUTUBE_DATA_URL, YOUTUBE_ID);
const OEMBED_URL = oembedUrl(YOUTUBE_OEMBED_URL, YOUTUBE_ID);
const WATCH_LINK = `https://www.youtube.com/watch?v=${YOUTUBE_ID}`;

const DATA_ANSWER = jsonReply({
  items: [
    {
      id: YOUTUBE_ID,
      snippet: {
        channelId: "UCtidewaternotes000000001",
        title: "Why harbours silt up",
        channelTitle: "Tidewater Notes",
        thumbnails: {
          medium: { url: `https://i.ytimg.com/vi/${YOUTUBE_ID}/mqdefault.jpg` },
        },
      },
      contentDetails: { duration: "PT12M34S" },
    },
  ],
});

const OEMBED_ANSWER = jsonReply({
  title: "Why harbours silt up",
  author_name: "Tidewater Notes",
  thumbnail_url: `https://i.ytimg.com/vi/${YOUTUBE_ID}/hqdefault.jpg`,
});

const VIDEO_INPUT = {
  youtubeId: YOUTUBE_ID,
  title: "Why harbours silt up",
  channel: "Tidewater Notes",
  channelId: "UCtidewaternotes000000001",
  durationSeconds: 754,
  thumbnailUrl: `https://i.ytimg.com/vi/${YOUTUBE_ID}/mqdefault.jpg`,
};

const DINGHY_INPUT = {
  youtubeId: "zZ9-yX_8wVu",
  title: "Restoring a clinker dinghy",
  channel: "Saltmarsh Workshop",
  channelId: null,
  durationSeconds: 1650,
  thumbnailUrl: "https://i.ytimg.com/vi/zZ9-yX_8wVu/hqdefault.jpg",
};

function quotaRefusal(reason: string, status = 403): CatalogReply {
  return jsonReply(
    { error: { code: status, errors: [{ reason }], message: "Refused." } },
    status,
  );
}

let context: LearningTestApi;

afterEach(async () => {
  await context.api.app.close();
});

async function start(youtubeApiKey: string | null): Promise<void> {
  context = await startLearningTestApi(NOW, { youtubeApiKey });
}

async function preview(link: string) {
  const response = await request(context.api.server)
    .get("/api/learning/videos/preview")
    .query({ url: link })
    .expect(200);
  return {
    text: response.text,
    body: parseBody(response, videoPreviewResponseSchema),
  };
}

async function add(input: object = VIDEO_INPUT) {
  const response = await request(context.api.server)
    .post("/api/learning/videos")
    .send(input)
    .expect(201);
  return parseBody(response, videoDetailSchema);
}

async function list() {
  return parseBody(
    await request(context.api.server).get("/api/learning/videos").expect(200),
    videoListResponseSchema,
  );
}

async function addWord(term: string, translation: string, place: object) {
  const response = await request(context.api.server)
    .post("/api/learning/vocabulary/words")
    .send({
      term,
      phonetic: null,
      pronunciationSource: null,
      sourceUrl: null,
      sense: {
        partOfSpeech: "noun",
        definition: null,
        translation,
        example: null,
        ownNote: null,
        source: "own",
      },
      sighting: { place, line: null, contextNote: null },
    })
    .expect(201);
  return parseBody(response, wordDetailSchema);
}

describe("GET /api/learning/videos/preview with a working key", () => {
  it.each([
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}`,
    `https://youtu.be/${YOUTUBE_ID}`,
    `https://www.youtube.com/shorts/${YOUTUBE_ID}`,
    `https://m.youtube.com/watch?v=${YOUTUBE_ID}`,
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}&t=42s&list=PLx0123456789&si=Tr4ck`,
  ])("previews %s with its duration, from the Data API alone", async (link) => {
    await start(API_KEY);
    context.catalogs.on(DATA_URL, DATA_ANSWER);

    expect((await preview(link)).body).toEqual({
      outcome: "preview",
      youtubeId: YOUTUBE_ID,
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
      channelId: "UCtidewaternotes000000001",
      durationSeconds: 754,
      thumbnailUrl: `https://i.ytimg.com/vi/${YOUTUBE_ID}/mqdefault.jpg`,
      source: "youtube_data",
      gap: null,
      alreadyWatchedOn: null,
    });
    expect(context.catalogs.requestedUrls()).toEqual([DATA_URL]);
    expect(context.metadataWarnings).toEqual([]);
  });

  it("never sends the key to the browser", async () => {
    await start(API_KEY);
    context.catalogs.on(DATA_URL, DATA_ANSWER);

    expect((await preview(WATCH_LINK)).text).not.toContain(API_KEY);
  });

  it("answers that YouTube does not know the video", async () => {
    await start(API_KEY);
    context.catalogs.on(DATA_URL, jsonReply({ items: [] }));

    expect((await preview(WATCH_LINK)).body).toEqual({
      outcome: "unknown_video",
    });
  });
});

describe("GET /api/learning/videos/preview without a usable key", () => {
  it("uses oEmbed without a key, says so and asks for the duration", async () => {
    await start(null);
    context.catalogs.on(OEMBED_URL, OEMBED_ANSWER);

    expect((await preview(WATCH_LINK)).body).toEqual({
      outcome: "preview",
      youtubeId: YOUTUBE_ID,
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
      channelId: null,
      durationSeconds: null,
      thumbnailUrl: `https://i.ytimg.com/vi/${YOUTUBE_ID}/hqdefault.jpg`,
      source: "oembed",
      gap: "no_key",
      alreadyWatchedOn: null,
    });
    expect(context.catalogs.requestedUrls()).toEqual([OEMBED_URL]);
  });

  it.each([
    ["a refused key", quotaRefusal("badRequest", 400), "key_refused"],
    ["a used-up quota", quotaRefusal("quotaExceeded"), "quota_used_up"],
    ["a silent Data API", "timeout", "youtube_unreachable"],
  ] as const)(
    "uses oEmbed after %s, says why, and logs it without the key",
    async (_case, dataAnswer, gap) => {
      await start(API_KEY);
      context.catalogs.on(DATA_URL, dataAnswer).on(OEMBED_URL, OEMBED_ANSWER);

      const answer = await preview(WATCH_LINK);

      expect(answer.body).toMatchObject({
        outcome: "preview",
        title: "Why harbours silt up",
        channel: "Tidewater Notes",
        durationSeconds: null,
        source: "oembed",
        gap,
      });
      expect(answer.text).not.toContain(API_KEY);
      expect(context.metadataWarnings).toHaveLength(1);
      expect(context.metadataWarnings.join("\n")).toContain(YOUTUBE_ID);
      expect(context.metadataWarnings.join("\n")).not.toContain(API_KEY);
    },
  );

  it("asks for the title, the channel and the duration without network, with or without a key", async () => {
    for (const key of [API_KEY, null]) {
      await start(key);
      context.catalogs.networkCut = true;

      const answer = await preview(WATCH_LINK);

      expect(answer.body).toEqual({
        outcome: "preview",
        youtubeId: YOUTUBE_ID,
        title: null,
        channel: null,
        channelId: null,
        durationSeconds: null,
        thumbnailUrl: `https://i.ytimg.com/vi/${YOUTUBE_ID}/mqdefault.jpg`,
        source: "none",
        gap: "youtube_unreachable",
        alreadyWatchedOn: null,
      });
      expect(context.metadataWarnings.join("\n")).not.toContain(API_KEY);
      await context.api.app.close();
    }
    await start(null);
  });

  it("asks for everything when YouTube withholds the details", async () => {
    await start(null);
    context.catalogs.on(OEMBED_URL, textReply("Unauthorized", 401));

    expect((await preview(WATCH_LINK)).body).toMatchObject({
      outcome: "preview",
      title: null,
      source: "none",
      gap: "details_withheld",
    });
  });

  it("answers that YouTube does not know the video", async () => {
    await start(null);
    context.catalogs.on(OEMBED_URL, textReply("Not Found", 404));

    expect((await preview(WATCH_LINK)).body).toEqual({
      outcome: "unknown_video",
    });
  });
});

describe("GET /api/learning/videos/preview with another link", () => {
  it.each([
    ["harbour lights season 2", "not_a_link"],
    ["https://vimeo.com/123456789", "another_site"],
    [`https://music.youtube.com/watch?v=${YOUTUBE_ID}`, "youtube_music"],
    ["https://www.youtube.com/playlist?list=PLx0123456789", "not_a_video"],
    ["https://www.youtube.com/@tidewaternotes", "not_a_video"],
  ])("refuses %s as %s, without asking YouTube", async (link, reason) => {
    await start(API_KEY);

    expect((await preview(link)).body).toEqual({ outcome: "refused", reason });
    expect(context.catalogs.requestedUrls()).toEqual([]);
  });

  it("refuses a missing or oversized link as invalid", async () => {
    await start(null);

    await request(context.api.server)
      .get("/api/learning/videos/preview")
      .expect(400);
    await request(context.api.server)
      .get("/api/learning/videos/preview")
      .query({ url: "h".repeat(501) })
      .expect(400);
  });
});

describe("POST /api/learning/videos", () => {
  it("adds the video as watched today, with its address on YouTube", async () => {
    await start(null);

    expect(await add()).toEqual({
      id: 1,
      youtubeId: YOUTUBE_ID,
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
      channelKey: "id:UCtidewaternotes000000001",
      durationSeconds: 754,
      thumbnailUrl: `https://i.ytimg.com/vi/${YOUTUBE_ID}/mqdefault.jpg`,
      day: TODAY,
      wordCount: 0,
      watchUrl: `https://www.youtube.com/watch?v=${YOUTUBE_ID}`,
      words: [],
      sightingCount: 0,
    });
    expect(context.catalogs.requestedUrls()).toEqual([]);
  });

  it("adds it on an earlier day, and refuses a later one", async () => {
    await start(null);

    expect((await add({ ...VIDEO_INPUT, day: "2026-11-30" })).day).toBe(
      "2026-11-30",
    );
    const refused = await request(context.api.server)
      .post("/api/learning/videos")
      .send({ ...VIDEO_INPUT, day: "2026-12-05" })
      .expect(400);
    expect(errorOf(refused).issues).toEqual([
      { path: "day", message: "must not be in the future" },
    ]);
  });

  it("adds a video already watched again, and the preview says when it was last watched", async () => {
    await start(null);
    context.catalogs.on(OEMBED_URL, OEMBED_ANSWER);
    await add({ ...VIDEO_INPUT, day: "2026-11-28" });

    expect((await preview(WATCH_LINK)).body).toMatchObject({
      alreadyWatchedOn: "2026-11-28",
    });

    const again = await add();

    expect(again.id).toBe(2);
    expect((await list()).videos.map((video) => video.day)).toEqual([
      TODAY,
      "2026-11-28",
    ]);
    expect((await preview(WATCH_LINK)).body).toMatchObject({
      alreadyWatchedOn: TODAY,
    });
  });

  it.each([
    [{ youtubeId: "short" }, "youtubeId"],
    [{ title: "  " }, "title"],
    [{ channel: "" }, "channel"],
    [{ durationSeconds: 0 }, "durationSeconds"],
    [{ durationSeconds: 86_401 }, "durationSeconds"],
    [{ thumbnailUrl: "https://example.org/x.jpg" }, "thumbnailUrl"],
    [{ channelId: "not an id" }, "channelId"],
  ])("refuses %j", async (change, path) => {
    await start(null);

    const refused = await request(context.api.server)
      .post("/api/learning/videos")
      .send({ ...VIDEO_INPUT, ...change })
      .expect(400);

    expect(errorOf(refused).issues.map((issue) => issue.path)).toEqual([path]);
    expect((await list()).videos).toEqual([]);
  });
});

describe("GET /api/learning/videos", () => {
  it("lists the videos from the most recent, and the channels with their totals", async () => {
    await start(null);
    await add({ ...VIDEO_INPUT, day: "2026-11-20" });
    await add({ ...DINGHY_INPUT, day: "2026-12-01" });
    await add({ ...VIDEO_INPUT, channelId: null, day: "2026-12-03" });

    const library = await list();

    expect(
      library.videos.map((video) => [video.id, video.day, video.channelKey]),
    ).toEqual([
      [3, "2026-12-03", "id:UCtidewaternotes000000001"],
      [2, "2026-12-01", "name:saltmarsh workshop"],
      [1, "2026-11-20", "id:UCtidewaternotes000000001"],
    ]);
    expect(library.channels).toEqual([
      {
        key: "id:UCtidewaternotes000000001",
        name: "Tidewater Notes",
        videoCount: 2,
        totalSeconds: 1508,
        lastWatchedOn: "2026-12-03",
      },
      {
        key: "name:saltmarsh workshop",
        name: "Saltmarsh Workshop",
        videoCount: 1,
        totalSeconds: 1650,
        lastWatchedOn: "2026-12-01",
      },
    ]);
  });

  it("is empty before the first video", async () => {
    await start(null);

    expect(await list()).toEqual({ videos: [], channels: [] });
  });
});

describe("a video entry", () => {
  it("is read alone, or not found", async () => {
    await start(null);
    const added = await add();

    expect(
      parseBody(
        await request(context.api.server)
          .get(`/api/learning/videos/${String(added.id)}`)
          .expect(200),
        videoDetailSchema,
      ),
    ).toEqual(added);
    await request(context.api.server)
      .get("/api/learning/videos/99")
      .expect(404);
  });

  it("has its day and its duration edited", async () => {
    await start(null);
    const added = await add();

    const edited = parseBody(
      await request(context.api.server)
        .put(`/api/learning/videos/${String(added.id)}`)
        .send({ day: "2026-12-02", durationSeconds: 800 })
        .expect(200),
      videoDetailSchema,
    );

    expect(edited).toEqual({
      ...added,
      day: "2026-12-02",
      durationSeconds: 800,
    });
    await request(context.api.server)
      .put("/api/learning/videos/99")
      .send({ day: "2026-12-02", durationSeconds: 800 })
      .expect(404);
    await request(context.api.server)
      .put(`/api/learning/videos/${String(added.id)}`)
      .send({ day: "2026-12-06", durationSeconds: 800 })
      .expect(400);
    await request(context.api.server)
      .put(`/api/learning/videos/${String(added.id)}`)
      .send({ day: "2026-12-02", durationSeconds: 800, title: "Other" })
      .expect(400);
  });

  it("is deleted with the sightings of its words, the words kept", async () => {
    await start(null);
    const added = await add();
    const word = await addWord("silt", "limon", {
      kind: "video",
      videoId: added.id,
    });

    await request(context.api.server)
      .delete(`/api/learning/videos/${String(added.id)}`)
      .expect(204);

    expect((await list()).videos).toEqual([]);
    expect(
      parseBody(
        await request(context.api.server)
          .get(`/api/learning/vocabulary/words/${String(word.id)}`)
          .expect(200),
        wordDetailSchema,
      ),
    ).toMatchObject({ term: "silt", sightingCount: 0 });
    await request(context.api.server)
      .delete(`/api/learning/videos/${String(added.id)}`)
      .expect(404);
  });
});

describe("the vocabulary of a video", () => {
  it("attaches a word to a video and shows it with its video", async () => {
    await start(null);
    const video = await add();
    const other = await add(DINGHY_INPUT);

    const silt = await addWord("silt", "limon", {
      kind: "video",
      videoId: video.id,
    });
    const dredge = await addWord("dredge", "draguer", {
      kind: "video",
      videoId: video.id,
    });
    await addWord("clinker", "à clin", { kind: "video", videoId: other.id });

    expect(silt.senses[0]?.sightings[0]).toMatchObject({
      place: {
        kind: "video",
        videoId: video.id,
        title: "Why harbours silt up",
        channel: "Tidewater Notes",
      },
      day: TODAY,
    });
    const detail = parseBody(
      await request(context.api.server)
        .get(`/api/learning/videos/${String(video.id)}`)
        .expect(200),
      videoDetailSchema,
    );
    expect(detail.words).toEqual([
      { wordId: dredge.id, term: "dredge", meaning: "draguer" },
      { wordId: silt.id, term: "silt", meaning: "limon" },
    ]);
    expect(detail.wordCount).toBe(2);
    expect(detail.sightingCount).toBe(2);
    expect(
      (await list()).videos.map((entry) => [entry.id, entry.wordCount]),
    ).toEqual([
      [2, 1],
      [1, 2],
    ]);
  });

  it("filters the vocabulary by video and offers the videos among the filters", async () => {
    await start(null);
    const video = await add();
    await addWord("silt", "limon", { kind: "video", videoId: video.id });

    const words = parseBody(
      await request(context.api.server)
        .get("/api/learning/vocabulary/words")
        .query({ videoId: String(video.id) })
        .expect(200),
      wordListResponseSchema,
    );

    expect(words.words.map((word) => word.term)).toEqual(["silt"]);
    expect(words.words[0]?.latest?.place).toMatchObject({
      kind: "video",
      videoId: video.id,
    });
    expect(words.filters.videos).toEqual([
      { videoId: video.id, title: "Why harbours silt up" },
    ]);
  });

  it("refuses a word in a video that does not exist", async () => {
    await start(null);

    const refused = await request(context.api.server)
      .post("/api/learning/vocabulary/words")
      .send({
        term: "silt",
        phonetic: null,
        pronunciationSource: null,
        sourceUrl: null,
        sense: {
          partOfSpeech: "noun",
          definition: null,
          translation: "limon",
          example: null,
          ownNote: null,
          source: "own",
        },
        sighting: {
          place: { kind: "video", videoId: 99 },
          line: null,
          contextNote: null,
        },
      })
      .expect(400);

    expect(errorOf(refused).issues.map((issue) => issue.path)).toEqual([
      "sighting.place",
    ]);
  });
});

describe("GET /api/learning/english-week", () => {
  it("adds the video time of the week to the series time, against the goal", async () => {
    await start(null);
    await add({ ...VIDEO_INPUT, day: "2026-12-01" });
    await add({ ...DINGHY_INPUT, day: "2026-12-04" });
    await add({ ...VIDEO_INPUT, day: "2026-11-29" });

    expect(
      parseBody(
        await request(context.api.server)
          .get("/api/learning/english-week")
          .expect(200),
        englishWeekSchema,
      ),
    ).toEqual({
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
      episodeCount: 0,
      episodeMinutes: 40,
      seriesSeconds: 0,
      videoCount: 2,
      videoSeconds: 2404,
      totalSeconds: 2404,
      goalHours: 5,
    });
  });

  it("follows the goal saved in the goals, and gives another week on request", async () => {
    await start(null);
    await add({ ...VIDEO_INPUT, day: "2026-11-25" });
    await request(context.api.server)
      .put("/api/goals")
      .send({ weeklyEnglishHours: 7.5 })
      .expect(200);

    expect(
      parseBody(
        await request(context.api.server)
          .get("/api/learning/english-week")
          .query({ date: "2026-11-27" })
          .expect(200),
        englishWeekSchema,
      ),
    ).toMatchObject({
      weekStart: "2026-11-23",
      weekEnd: "2026-11-29",
      videoCount: 1,
      totalSeconds: 754,
      goalHours: 7.5,
    });
  });
});

describe("the score with videos", () => {
  it("counts a video in the English episodes criterion by its duration, and in no other pillar", async () => {
    await start(null);
    const scoreOf = async () =>
      parseBody(
        await request(context.api.server).get("/api/score").expect(200),
        scoreResponseSchema,
      );
    const before = await scoreOf();

    await add({ ...VIDEO_INPUT, durationSeconds: 80 * 60 });
    const after = await scoreOf();

    const pillar = (score: typeof after, key: string) =>
      score.pillars.find((candidate) => candidate.key === key);
    const english = pillar(after, "learning")?.criteria.find(
      (criterion) => criterion.key === "englishEpisodes",
    );
    expect(english).toMatchObject({
      points: Math.round((120 * 2) / (150 / 7)),
      inputs: { count: 2, cappedCount: 2, weeklyTarget: 5 },
    });
    expect(pillar(before, "learning")?.points).toBe(0);
    expect(pillar(after, "health")?.criteria).toEqual(
      pillar(before, "health")?.criteria,
    );
    expect(pillar(after, "social")?.criteria).toEqual(
      pillar(before, "social")?.criteria,
    );
    expect(after.total - before.total).toBe(english?.points);
  });
});
