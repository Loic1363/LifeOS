import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  type CalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { VideoDetails } from "../../domain/learning/video.js";
import type { SenseDetails } from "../../domain/learning/vocabulary.js";
import { PrismaVideoRepository } from "./prisma-video-repository.js";
import { PrismaVocabularyRepository } from "./prisma-vocabulary-repository.js";

const prisma = createTestPrismaClient();
const videos = new PrismaVideoRepository(prisma);
const vocabulary = new PrismaVocabularyRepository(prisma);

function day(dayOfMonth: number): CalendarDate {
  return unsafeCalendarDate(2026, 11, dayOfMonth);
}

function harbour(changes: Partial<VideoDetails> = {}): VideoDetails {
  return {
    youtubeId: "aB3_dE-9xYz",
    title: "Why harbours silt up",
    channel: "Tidewater Notes",
    channelId: "UCtidewaternotes000000001",
    durationSeconds: 754,
    thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
    day: day(20),
    ...changes,
  };
}

const DINGHY: VideoDetails = {
  youtubeId: "zZ9-yX_8wVu",
  title: "Restoring a clinker dinghy",
  channel: "Saltmarsh Workshop",
  channelId: null,
  durationSeconds: 1650,
  thumbnailUrl: "https://i.ytimg.com/vi/zZ9-yX_8wVu/hqdefault.jpg",
  day: day(25),
};

const SILT: SenseDetails = {
  partOfSpeech: "noun",
  definition: "Fine sand or earth carried by water.",
  translation: "limon",
  example: null,
  source: "dictionary",
  ownNote: null,
};

async function addSilt(videoId: number, on: CalendarDate = day(20)) {
  return vocabulary.add({
    term: "silt",
    normalizedTerm: "silt",
    phonetic: null,
    sourceUrl: null,
    audio: null,
    sense: SILT,
    sighting: {
      place: { kind: "video", videoId },
      day: on,
      line: "The silt settles where the current slows.",
      contextNote: null,
    },
  });
}

function insertVideo(columns: string, values: string): Promise<number> {
  return prisma.$executeRawUnsafe(
    `INSERT INTO "learning_video" (${columns}) VALUES (${values})`,
  );
}

const EVERY_COLUMN =
  '"youtube_id", "title", "channel", "channel_id", "duration_seconds", "thumbnail_url", "log_day"';

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaVideoRepository", () => {
  it("round trips a video entry, with and without a channel identifier", async () => {
    const added = await videos.add(harbour());
    const withoutChannelId = await videos.add(DINGHY);

    expect(added).toEqual({ id: added.id, ...harbour() });
    expect(await videos.find(added.id)).toEqual(added);
    expect(await videos.find(withoutChannelId.id)).toEqual({
      id: withoutChannelId.id,
      ...DINGHY,
    });
    expect(await videos.find(99_999)).toBeNull();
  });

  it("lists the entries from the most recent day, the latest entry of a day first", async () => {
    const first = await videos.add(harbour({ day: day(10) }));
    const second = await videos.add(DINGHY);
    const sameDay = await videos.add(harbour({ day: day(25) }));

    expect((await videos.list()).map((video) => video.id)).toEqual([
      sameDay.id,
      second.id,
      first.id,
    ]);
  });

  it("stores a video watched twice as two entries", async () => {
    await videos.add(harbour({ day: day(10) }));
    await videos.add(harbour({ day: day(22) }));
    await videos.add(DINGHY);

    expect(
      (await videos.findByYoutubeId("aB3_dE-9xYz")).map((video) => video.day),
    ).toEqual([day(22), day(10)]);
    expect(await videos.findByYoutubeId("unknownVid0")).toEqual([]);
  });

  it("finds the entries of a span of days, both ends included, oldest first", async () => {
    await videos.add(harbour({ day: day(9) }));
    const onFirstDay = await videos.add(harbour({ day: day(10) }));
    const onLastDay = await videos.add(DINGHY);
    await videos.add(harbour({ day: day(26) }));

    expect(
      (await videos.findBetween(day(10), day(25))).map((video) => video.id),
    ).toEqual([onFirstDay.id, onLastDay.id]);
  });

  it("edits the day and the duration of an entry, and nothing else", async () => {
    const added = await videos.add(harbour());

    expect(
      await videos.update(added.id, { day: day(18), durationSeconds: 800 }),
    ).toEqual({ ...added, day: day(18), durationSeconds: 800 });
    expect(
      await videos.update(99_999, { day: day(18), durationSeconds: 800 }),
    ).toBeNull();
  });

  it("removes one entry, or all of them", async () => {
    const first = await videos.add(harbour());
    const second = await videos.add(DINGHY);

    expect(await videos.remove(first.id)).toBe(true);
    expect(await videos.remove(first.id)).toBe(false);
    expect((await videos.list()).map((video) => video.id)).toEqual([second.id]);

    await videos.removeAll();

    expect(await videos.list()).toEqual([]);
  });

  it("has no instant column", async () => {
    const columns = await prisma.$queryRawUnsafe<{ data_type: string }[]>(
      `SELECT data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'learning_video'`,
    );

    expect(columns.length).toBe(8);
    expect(
      columns.filter((column) => column.data_type.startsWith("timestamp")),
    ).toEqual([]);
  });
});

describe("the rules the database keeps for a video", () => {
  const valid = `'aB3_dE-9xYz', 'A title', 'A channel', NULL, 600, 'https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg', DATE '2026-11-20'`;

  it("accepts a row that follows them", async () => {
    expect(await insertVideo(EVERY_COLUMN, valid)).toBe(1);
  });

  it.each([
    ["an identifier that is not one of YouTube", `'short'`, `'aB3_dE-9xYz'`],
    ["a blank title", `'  '`, `'A title'`],
    ["a blank channel", `''`, `'A channel'`],
    ["a channel identifier with a space", `'not an id'`, `NULL`],
    ["a duration of zero", `0`, `600`],
    ["a duration over one day", `86401`, `600`],
    [
      "a thumbnail from another host",
      `'https://example.org/vi/aB3_dE-9xYz/mqdefault.jpg'`,
      `'https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg'`,
    ],
  ])("refuses %s", async (_rule, wrong, right) => {
    await expect(
      insertVideo(EVERY_COLUMN, valid.replace(right, wrong)),
    ).rejects.toThrow();
  });
});

describe("the words met in a video", () => {
  it("are stored with their video and read back with its title and channel", async () => {
    const video = await videos.add(harbour());

    const word = await addSilt(video.id);

    expect(word.senses[0]?.sightings).toEqual([
      {
        id: word.senses[0]?.sightings[0]?.id,
        place: {
          kind: "video",
          videoId: video.id,
          title: "Why harbours silt up",
          channel: "Tidewater Notes",
        },
        day: day(20),
        line: "The silt settles where the current slows.",
        contextNote: null,
      },
    ]);
    expect(
      await vocabulary.resolvePlace({ kind: "video", videoId: video.id }),
    ).toEqual({
      kind: "video",
      videoId: video.id,
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
    });
    expect(
      await vocabulary.resolvePlace({ kind: "video", videoId: 99_999 }),
    ).toBeNull();
  });

  it("are listed for one video only", async () => {
    const video = await videos.add(harbour());
    const other = await videos.add(DINGHY);
    await addSilt(video.id);

    expect(
      (await vocabulary.list({ videoId: video.id })).map((word) => word.term),
    ).toEqual(["silt"]);
    expect(await vocabulary.list({ videoId: other.id })).toEqual([]);
  });

  it("lose their sighting when the entry is removed, and stay in the vocabulary", async () => {
    const video = await videos.add(harbour());
    const rewatch = await videos.add(harbour({ day: day(27) }));
    const word = await addSilt(video.id);
    const sense = word.senses[0];
    await vocabulary.addSighting(sense?.id ?? 0, {
      place: { kind: "video", videoId: rewatch.id },
      day: day(27),
      line: null,
      contextNote: null,
    });

    await videos.remove(video.id);

    const kept = await vocabulary.find(word.id);
    expect(kept?.term).toBe("silt");
    expect(
      kept?.senses[0]?.sightings.map((sighting) => sighting.place),
    ).toEqual([
      {
        kind: "video",
        videoId: rewatch.id,
        title: "Why harbours silt up",
        channel: "Tidewater Notes",
      },
    ]);
  });

  it("have exactly one place: the database refuses a sighting with none or with two", async () => {
    const video = await videos.add(harbour());
    const word = await addSilt(video.id);
    const senseId = word.senses[0]?.id ?? 0;
    const insert = (columns: string, values: string) =>
      prisma.$executeRawUnsafe(
        `INSERT INTO "learning_sighting" ("sense_id", "log_day", ${columns}) VALUES (${String(senseId)}, DATE '2026-11-20', ${values})`,
      );
    const book = await prisma.learningBook.create({
      data: { title: "Small Rivers", authors: [], language: "english" },
    });

    expect(await insert('"video_id"', String(video.id))).toBe(1);
    await expect(insert('"line"', "'no place'")).rejects.toThrow();
    await expect(
      insert(
        '"video_id", "book_id"',
        `${String(video.id)}, ${String(book.id)}`,
      ),
    ).rejects.toThrow();
    await expect(
      insert('"video_id", "page"', `${String(video.id)}, 12`),
    ).rejects.toThrow();
  });
});
