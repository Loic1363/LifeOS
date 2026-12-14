import { describe, expect, it } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  type ScriptedRoadData,
  ScriptedRoadSource,
} from "../../../test/scripted-road-source.js";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import type { Drive } from "../../domain/road/drives.js";
import type { RoadPosition } from "../../domain/road/track-lines.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { type RoadDay, GetRoadDay } from "./get-road-day.js";
import { UNCONFIGURED_ROAD, configuredRoad } from "./road-source.js";

const NOON_ON_MONDAY = new Date("2026-12-14T12:00:00Z");

function drive(
  startedAt: string,
  endedAt: string,
  distanceMeters: number,
  durationSeconds: number,
): Drive {
  return {
    startedAt: new Date(startedAt),
    endedAt: new Date(endedAt),
    distanceMeters,
    durationSeconds,
  };
}

function position(
  at: string,
  latitude: number,
  longitude: number,
  trackId: number,
  city: string,
): RoadPosition {
  return {
    at: new Date(at),
    latitude,
    longitude,
    trackId,
    city,
    country: "New Zealand",
  };
}

const DATA: ScriptedRoadData = {
  drives: [
    drive("2025-06-02T07:00:00Z", "2025-06-02T08:00:00Z", 40_000, 3_600),
    drive("2026-11-20T08:00:00Z", "2026-11-20T09:00:00Z", 50_000, 3_600),
    drive("2026-12-10T06:30:00Z", "2026-12-10T07:00:00Z", 20_000, 1_800),
    drive("2026-12-11T06:40:00Z", "2026-12-11T07:05:00Z", 18_420, 1_500),
    drive("2026-12-11T16:10:00Z", "2026-12-11T16:41:00Z", 19_030, 1_860),
    drive("2026-12-14T06:50:00Z", "2026-12-14T07:20:00Z", 18_000, 1_800),
  ],
  positions: [
    position("2026-12-11T06:40:00Z", -43.58512, 172.57031, 1, "Christchurch"),
    position("2026-12-11T06:49:00Z", -43.56702, 172.62411, 1, "Christchurch"),
    position("2026-12-11T06:58:00Z", -43.55301, 172.68342, 1, "Christchurch"),
    position("2026-12-11T16:10:00Z", -43.55301, 172.68342, 2, "Christchurch"),
    position("2026-12-11T16:19:00Z", -43.54321, 172.52511, 2, "Hornby"),
    position("2026-12-11T16:28:00Z", -43.58512, 172.57031, 2, "Christchurch"),
  ],
  visits: [
    {
      arrivedAt: new Date("2026-12-11T07:05:00Z"),
      leftAt: new Date("2026-12-11T16:10:00Z"),
      displayName: "Harbourline Depot",
      locationLabel: "Woolston",
      hasPlace: true,
      coordinates: { latitude: -43.55301, longitude: 172.68342 },
    },
  ],
  stats: [
    {
      year: 2026,
      distanceKm: 9_999,
      monthKm: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 880, 120],
    },
    {
      year: 2025,
      distanceKm: 10_412,
      monthKm: [870, 850, 860, 870, 880, 860, 870, 860, 870, 880, 860, 882],
    },
  ],
};

function setUp(data: ScriptedRoadData = DATA) {
  const source = new ScriptedRoadSource(data);
  const roadDay = new GetRoadDay(
    configuredRoad(source),
    new FixedClock(NOON_ON_MONDAY),
  );
  return { source, roadDay };
}

function ready(day: RoadDay): Extract<RoadDay, { state: "ready" }> {
  if (day.state !== "ready") {
    throw new Error(`Expected a ready day, got ${day.state}`);
  }
  return day;
}

describe("a day on the road", () => {
  it("gives the day's distance, time on the road and drives from Dawarich's tracks", async () => {
    const day = ready(await setUp().roadDay.execute("2026-12-11"));

    expect(day.source).toBe("dawarich");
    expect(day.day).toEqual({
      distanceMeters: 37_450,
      durationSeconds: 3_360,
      drives: 2,
    });
  });

  it("draws one line per drive, lists the stops and the cities passed", async () => {
    const day = ready(await setUp().roadDay.execute("2026-12-11"));

    expect(day.lines.map((line) => line.length)).toEqual([3, 3]);
    expect(day.stops.map((stop) => stop.name)).toEqual(["Harbourline Depot"]);
    expect(day.cities).toEqual([
      { name: "Christchurch", country: "New Zealand" },
      { name: "Hornby", country: "New Zealand" },
    ]);
  });

  it("gives the ISO week day by day, the month and the year", async () => {
    const day = ready(await setUp().roadDay.execute("2026-12-11"));

    expect(formatIsoWeek(day.periods.week.isoWeek)).toBe("2026-W50");
    expect(
      day.periods.week.days.map((entry) => [
        formatCalendarDate(entry.date),
        entry.distanceMeters,
      ]),
    ).toEqual([
      ["2026-12-07", 0],
      ["2026-12-08", 0],
      ["2026-12-09", 0],
      ["2026-12-10", 20_000],
      ["2026-12-11", 37_450],
      ["2026-12-12", 0],
      ["2026-12-13", 0],
    ]);
    expect(day.periods.month).toEqual({
      month: { year: 2026, month: 12 },
      distanceMeters: 75_450,
      durationSeconds: 6_960,
    });
    expect(day.periods.year).toEqual({
      year: 2026,
      distanceMeters: 1_880_000 + 75_450,
    });
  });

  it("asks for the week and the month, the day's points and visits, and the statistics", async () => {
    const { source, roadDay } = setUp();

    await roadDay.execute("2026-12-11");

    expect([...source.calls].sort()).toEqual([
      "points",
      "stats",
      "tracks",
      "tracks",
      "visits",
    ]);
  });

  it("counts the current month live in the year of an earlier month", async () => {
    const { source, roadDay } = setUp();
    const day = ready(await roadDay.execute("2026-11-20"));

    expect(day.periods.month.distanceMeters).toBe(50_000);
    expect(day.periods.year.distanceMeters).toBe(1_880_000 + 75_450);
    expect(source.calls.filter((call) => call === "tracks")).toHaveLength(3);
  });

  it("takes a past year from Dawarich's statistics alone", async () => {
    const day = await setUp().roadDay.execute("2025-06-02");

    expect(day.state).toBe("ready");
    expect(day.state === "ready" && day.periods.year).toEqual({
      year: 2025,
      distanceMeters: 10_412_000,
    });
  });

  it("is empty without any drive or point that day, and still gives the periods", async () => {
    const day = await setUp().roadDay.execute("2026-12-13");

    expect(day).toMatchObject({
      state: "empty",
      source: "dawarich",
      periods: { month: { distanceMeters: 75_450 } },
    });
  });

  it("is ready with points that Dawarich has not yet joined into a track", async () => {
    const day = ready(
      await setUp({
        positions: [
          position("2026-12-14T11:59:00Z", -43.58, 172.57, 9, "Christchurch"),
          position("2026-12-14T11:59:30Z", -43.57, 172.58, 9, "Christchurch"),
        ],
      }).roadDay.execute("2026-12-14"),
    );

    expect(day.day).toEqual({
      distanceMeters: 0,
      durationSeconds: 0,
      drives: 0,
    });
    expect(day.lines).toHaveLength(1);
  });

  it("is unavailable as a whole when one call fails, with the first failure", async () => {
    const { source, roadDay } = setUp();
    source.failOn("points", "timed_out").failOn("stats", "unreachable");

    expect(await roadDay.execute("2026-12-11")).toEqual({
      state: "unavailable",
      date: unsafeCalendarDate(2026, 12, 11),
      failure: "timed_out",
    });
  });

  it("is not configured without a source, and asks nothing", async () => {
    const day = await new GetRoadDay(
      UNCONFIGURED_ROAD,
      new FixedClock(NOON_ON_MONDAY),
    ).execute("2026-12-11");

    expect(day).toEqual({
      state: "not_configured",
      date: unsafeCalendarDate(2026, 12, 11),
    });
  });

  it.each(["2026-12-15", "2026-13-01", "yesterday"])(
    "refuses the day %s",
    async (text) => {
      await expect(setUp().roadDay.execute(text)).rejects.toBeInstanceOf(
        InvalidInputError,
      );
    },
  );
});
