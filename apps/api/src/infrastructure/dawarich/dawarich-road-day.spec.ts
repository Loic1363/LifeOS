import { describe, expect, it } from "vitest";
import {
  DAWARICH_TEST_KEY,
  DAWARICH_TEST_URL,
  serveDawarich,
} from "../../../test/dawarich-server.js";
import {
  FakeCatalogServer,
  jsonReply,
} from "../../../test/fake-catalog-server.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type RoadDay,
  GetRoadDay,
} from "../../application/road/get-road-day.js";
import { configuredRoad } from "../../application/road/road-source.js";
import {
  DAWARICH_TIMEOUT_MILLISECONDS,
  DawarichClient,
} from "./dawarich-client.js";

const NOON_ON_SATURDAY = new Date("2026-12-12T12:00:00Z");

function roadDayOf(server: FakeCatalogServer): GetRoadDay {
  return new GetRoadDay(
    configuredRoad(
      new DawarichClient({
        fetch: server.fetch,
        baseUrl: DAWARICH_TEST_URL,
        apiKey: DAWARICH_TEST_KEY,
        timeoutMilliseconds: DAWARICH_TIMEOUT_MILLISECONDS,
      }),
    ),
    new FixedClock(NOON_ON_SATURDAY),
  );
}

function ready(day: RoadDay): Extract<RoadDay, { state: "ready" }> {
  if (day.state !== "ready") {
    throw new Error(`Expected a ready day, got ${day.state}`);
  }
  return day;
}

describe("a day read from answers shaped like Dawarich 1.23.0", () => {
  it("counts Dawarich's tracks, half of the drive that crossed midnight included", async () => {
    const day = ready(await roadDayOf(serveDawarich()).execute("2026-12-11"));

    expect(day.day).toEqual({
      distanceMeters: 12_000 + 18_420 + 19_030,
      durationSeconds: 1_200 + 1_500 + 1_860,
      drives: 3,
    });
  });

  it("draws the points Dawarich returned, a line that stops short of its stop included", async () => {
    const day = ready(await roadDayOf(serveDawarich()).execute("2026-12-11"));

    expect(day.lines.map((line) => line.length)).toEqual([3, 5, 4]);
    expect(day.lines[1]?.at(-1)).toEqual({
      latitude: -43.55603,
      longitude: 172.67702,
    });
    expect(day.stops[0]?.coordinates).toEqual({
      latitude: -43.55301,
      longitude: 172.68342,
    });
  });

  it("lists the stops by arrival with the names LifeOS shows", async () => {
    const day = ready(await roadDayOf(serveDawarich()).execute("2026-12-11"));

    expect(
      day.stops.map((stop) => [
        stop.arrivedAt.toISOString(),
        stop.name,
        stop.named,
      ]),
    ).toEqual([
      ["2026-12-11T07:05:00.000Z", "Harbourline Depot", true],
      ["2026-12-11T12:20:00.000Z", "Southgate Charging Hub", true],
      ["2026-12-11T13:30:00.000Z", null, false],
      ["2026-12-11T16:40:00.000Z", "Halswell", true],
    ]);
  });

  it("lists the cities in the order they were passed", async () => {
    const day = ready(await roadDayOf(serveDawarich()).execute("2026-12-11"));

    expect(day.cities).toEqual([
      { name: "Rolleston", country: "New Zealand" },
      { name: "Christchurch", country: "New Zealand" },
    ]);
  });

  it("gives the week, the month from the tracks and the year from the statistics before December", async () => {
    const day = ready(await roadDayOf(serveDawarich()).execute("2026-12-11"));

    expect(
      day.periods.week.days.map((entry) => [
        formatCalendarDate(entry.date),
        entry.distanceMeters,
      ]),
    ).toEqual([
      ["2026-12-07", 0],
      ["2026-12-08", 0],
      ["2026-12-09", 21_000],
      ["2026-12-10", 12_000],
      ["2026-12-11", 49_450],
      ["2026-12-12", 0],
      ["2026-12-13", 0],
    ]);
    expect(day.periods.month.distanceMeters).toBe(82_450);
    expect(day.periods.year.distanceMeters).toBe(9_273_000 + 82_450);
  });

  it("is empty on a day without tracks or points", async () => {
    const server = serveDawarich(new FakeCatalogServer(), {
      points: jsonReply([]),
      visits: jsonReply([]),
    });

    expect(await roadDayOf(server).execute("2026-12-12")).toMatchObject({
      state: "empty",
      source: "dawarich",
      periods: { month: { distanceMeters: 82_450 } },
    });
  });
});
