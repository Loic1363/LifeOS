import { describe, expect, it } from "vitest";
import { FakeVideoRepository } from "../../../test/fake-learning-repositories.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  DURATION_MESSAGE,
  TITLE_MESSAGE,
} from "../../domain/learning/video.js";
import { isInvalidInputError } from "../invalid-input-error.js";
import { ManageVideos, type NewVideoRequest } from "./manage-videos.js";

const FRIDAY_EVENING = new Date("2026-12-04T20:30:00+01:00");
const FRIDAY_NIGHT = new Date("2026-12-05T02:10:00+01:00");

function request(changes: Partial<NewVideoRequest> = {}): NewVideoRequest {
  return {
    youtubeId: "aB3_dE-9xYz",
    title: "Why harbours silt up",
    channel: "Tidewater Notes",
    channelId: "UCtidewaternotes000000001",
    durationSeconds: 754,
    thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
    ...changes,
  };
}

function setUp(now: Date = FRIDAY_EVENING) {
  const repository = new FakeVideoRepository();
  return {
    repository,
    videos: new ManageVideos(repository, new FixedClock(now)),
  };
}

async function issuesOf(attempt: Promise<unknown>) {
  try {
    await attempt;
    return [];
  } catch (error) {
    if (!isInvalidInputError(error)) {
      throw error;
    }
    return error.issues;
  }
}

describe("ManageVideos", () => {
  it("adds a video as watched today, in its channel", async () => {
    const { videos, repository } = setUp();

    const added = await videos.add(request());

    expect(added).toEqual({
      video: {
        id: 1,
        ...request(),
        day: unsafeCalendarDate(2026, 12, 4),
      },
      channelKey: "id:UCtidewaternotes000000001",
    });
    expect(await repository.list()).toHaveLength(1);
  });

  it("counts a video added before 05:00 on the day before", async () => {
    const { videos } = setUp(FRIDAY_NIGHT);

    expect((await videos.add(request())).video.day).toEqual(
      unsafeCalendarDate(2026, 12, 4),
    );
  });

  it("adds a video on an earlier day, never on a later one", async () => {
    const { videos } = setUp();

    expect(
      (await videos.add(request({ day: "2026-11-30" }))).video.day,
    ).toEqual(unsafeCalendarDate(2026, 11, 30));
    expect(await issuesOf(videos.add(request({ day: "2026-12-05" })))).toEqual([
      { path: ["day"], message: "must not be in the future" },
    ]);
  });

  it("adds a video already watched again, as another entry", async () => {
    const { videos, repository } = setUp();

    await videos.add(request({ day: "2026-11-28" }));
    const again = await videos.add(request());

    expect(again.video.id).toBe(2);
    expect(await repository.findByYoutubeId("aB3_dE-9xYz")).toHaveLength(2);
  });

  it("refuses a video that breaks the rules, naming each field", async () => {
    const { videos, repository } = setUp();

    expect(
      await issuesOf(videos.add(request({ title: " ", durationSeconds: 0 }))),
    ).toEqual([
      { path: ["title"], message: TITLE_MESSAGE },
      { path: ["durationSeconds"], message: DURATION_MESSAGE },
    ]);
    expect(await repository.list()).toEqual([]);
  });

  it("lists the videos from the most recent, each with its channel, and the channels", async () => {
    const { videos } = setUp();
    await videos.add(request({ day: "2026-11-20" }));
    await videos.add(
      request({
        youtubeId: "zZ9-yX_8wVu",
        title: "A clinker dinghy",
        channel: "Saltmarsh Workshop",
        channelId: null,
        durationSeconds: 1650,
        day: "2026-12-01",
      }),
    );
    await videos.add(request({ channelId: null, day: "2026-12-03" }));

    const library = await videos.library();

    expect(
      library.videos.map(({ video, channelKey }) => [video.id, channelKey]),
    ).toEqual([
      [3, "id:UCtidewaternotes000000001"],
      [2, "name:saltmarsh workshop"],
      [1, "id:UCtidewaternotes000000001"],
    ]);
    expect(library.channels).toEqual([
      {
        key: "id:UCtidewaternotes000000001",
        name: "Tidewater Notes",
        videoCount: 2,
        totalSeconds: 1508,
        lastWatchedOn: unsafeCalendarDate(2026, 12, 3),
      },
      {
        key: "name:saltmarsh workshop",
        name: "Saltmarsh Workshop",
        videoCount: 1,
        totalSeconds: 1650,
        lastWatchedOn: unsafeCalendarDate(2026, 12, 1),
      },
    ]);
  });

  it("finds one video, or nothing", async () => {
    const { videos } = setUp();
    const added = await videos.add(request());

    expect(await videos.find(added.video.id)).toEqual(added);
    expect(await videos.find(99)).toBeNull();
  });

  it("edits the day and the duration of an entry, and nothing else", async () => {
    const { videos } = setUp();
    const added = await videos.add(request());

    const edited = await videos.update(added.video.id, {
      day: "2026-12-02",
      durationSeconds: 800,
    });

    expect(edited?.video).toEqual({
      ...added.video,
      day: unsafeCalendarDate(2026, 12, 2),
      durationSeconds: 800,
    });
    expect(
      await videos.update(99, { day: "2026-12-02", durationSeconds: 800 }),
    ).toBeNull();
  });

  it("refuses an edit to a later day or to a duration out of range", async () => {
    const { videos } = setUp();
    const added = await videos.add(request());

    expect(
      await issuesOf(
        videos.update(added.video.id, {
          day: "2026-12-06",
          durationSeconds: 800,
        }),
      ),
    ).toEqual([{ path: ["day"], message: "must not be in the future" }]);
    expect(
      await issuesOf(
        videos.update(added.video.id, {
          day: "2026-12-02",
          durationSeconds: 86_401,
        }),
      ),
    ).toEqual([{ path: ["durationSeconds"], message: DURATION_MESSAGE }]);
    expect((await videos.find(added.video.id))?.video).toEqual(added.video);
  });

  it("deletes an entry and leaves the other viewing of the same video", async () => {
    const { videos, repository } = setUp();
    const first = await videos.add(request({ day: "2026-11-28" }));
    const second = await videos.add(request());

    expect(await videos.remove(first.video.id)).toBe(true);
    expect(await videos.remove(first.video.id)).toBe(false);
    expect((await repository.list()).map((video) => video.id)).toEqual([
      second.video.id,
    ]);
  });
});
