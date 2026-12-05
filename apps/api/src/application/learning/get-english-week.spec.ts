import { describe, expect, it } from "vitest";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { createFakeLearningStore } from "../../../test/fake-learning-repositories.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";
import { GetEnglishWeek } from "./get-english-week.js";

const THURSDAY = new Date("2026-12-03T21:00:00+01:00");
const MONDAY = unsafeCalendarDate(2026, 11, 30);
const SUNDAY = unsafeCalendarDate(2026, 12, 6);

async function setUp(weeklyEnglishHours: number | null = null) {
  const store = createFakeLearningStore();
  const series = await store.series.add({
    tvmazeId: 1,
    name: "Harbour Lights",
    premiered: null,
    ended: null,
    network: null,
    tvmazeUrl: null,
    episodes: [
      { tvmazeId: 11, season: 1, number: 1, title: "One", airDate: null },
    ],
    cover: null,
    status: "in_progress",
    takenAt: THURSDAY,
  });
  const episodeId = series.episodes[0]?.id ?? 0;
  const watch = (
    day: number,
    month: number,
    audioLanguage: "english" | "french",
  ) =>
    store.series.addViewing({
      episodeId,
      day: unsafeCalendarDate(2026, month, day),
      audioLanguage,
      subtitles: "none",
    });
  const video = (day: number, month: number, durationSeconds: number) =>
    store.videos.add({
      youtubeId: "aB3_dE-9xYz",
      title: "Why harbours silt up",
      channel: "Tidewater Notes",
      channelId: null,
      durationSeconds,
      thumbnailUrl: "https://i.ytimg.com/vi/aB3_dE-9xYz/mqdefault.jpg",
      day: unsafeCalendarDate(2026, month, day),
    });
  return {
    watch,
    video,
    week: new GetEnglishWeek(
      store.series,
      store.videos,
      new FakeGoalsRepository({ ...EMPTY_GOALS, weeklyEnglishHours }),
      new FixedClock(THURSDAY),
    ),
  };
}

describe("GetEnglishWeek", () => {
  it("adds the series time and the video time of the current week, against 5 hours by default", async () => {
    const { week, watch, video } = await setUp();
    await watch(30, 11, "english");
    await watch(2, 12, "english");
    await watch(2, 12, "french");
    await watch(29, 11, "english");
    await video(1, 12, 754);
    await video(3, 12, 1200);
    await video(28, 11, 3000);

    expect(await week.execute(undefined)).toEqual({
      from: MONDAY,
      to: SUNDAY,
      episodeCount: 2,
      seriesSeconds: 4800,
      videoCount: 2,
      videoSeconds: 1954,
      totalSeconds: 6754,
      goalHours: 5,
    });
  });

  it("is empty in a week without English, the goal still shown", async () => {
    const { week } = await setUp();

    expect(await week.execute(undefined)).toMatchObject({
      episodeCount: 0,
      videoCount: 0,
      totalSeconds: 0,
      goalHours: 5,
    });
  });

  it("follows the goal edited in the goals", async () => {
    const { week } = await setUp(7.5);

    expect((await week.execute(undefined)).goalHours).toBe(7.5);
  });

  it("gives the week of an earlier day", async () => {
    const { week, video } = await setUp();
    await video(25, 11, 900);

    expect(await week.execute("2026-11-27")).toMatchObject({
      from: unsafeCalendarDate(2026, 11, 23),
      to: unsafeCalendarDate(2026, 11, 29),
      videoCount: 1,
      totalSeconds: 900,
    });
  });
});
