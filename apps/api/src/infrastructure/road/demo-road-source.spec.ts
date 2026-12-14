import { describe, expect, it } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  GetRoadDay,
  type RoadDay,
} from "../../application/road/get-road-day.js";
import { configuredRoad } from "../../application/road/road-source.js";
import {
  calendarDateRange,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";
import { distanceMeters } from "../../domain/road/coordinates.js";
import { dayRange } from "../../domain/road/road-periods.js";
import { pointCount } from "../../domain/road/track-simplification.js";
import { createRoadSource } from "./create-road-source.js";
import { demoDay } from "./demo-road-days.js";
import { DemoRoadSource } from "./demo-road-source.js";

const AFTERNOON = new Date("2026-12-14T14:30:00Z");
const CHRISTCHURCH = { latitude: -43.53, longitude: 172.63 };
const SOUTHERN_LATITUDE_LIMIT = -40;
const DEMO_RADIUS_METERS = 40_000;

function roadDay(clock = new FixedClock(AFTERNOON)): GetRoadDay {
  return new GetRoadDay(configuredRoad(new DemoRoadSource(clock)), clock);
}

function ready(day: RoadDay): Extract<RoadDay, { state: "ready" }> {
  if (day.state !== "ready") {
    throw new Error(`Expected a ready day, got ${day.state}`);
  }
  return day;
}

describe("the demo road source", () => {
  it("is the same for the same day", () => {
    const date = unsafeCalendarDate(2026, 12, 9);

    expect(demoDay(date)).toEqual(demoDay(date));
  });

  it("drives every working day to the depot, with stops at named places", async () => {
    const day = ready(await roadDay().execute("2026-12-09"));

    expect(day.source).toBe("demo");
    expect(day.day.drives).toBeGreaterThanOrEqual(2);
    expect(day.day.distanceMeters).toBeGreaterThan(20_000);
    expect(day.day.durationSeconds).toBeGreaterThan(20 * 60);
    expect(day.stops[0]).toMatchObject({
      name: "Harbourline Depot",
      named: true,
    });
    expect(day.cities[0]).toEqual({
      name: "Christchurch",
      country: "New Zealand",
    });
    expect(pointCount(day.lines)).toBeLessThanOrEqual(600);
  });

  it("stays around Christchurch, in the southern hemisphere", async () => {
    const source = new DemoRoadSource(new FixedClock(AFTERNOON));
    for (const date of calendarDateRange(
      unsafeCalendarDate(2026, 11, 1),
      unsafeCalendarDate(2026, 12, 14),
    )) {
      const read = await source.positions(dayRange(date));
      const positions = read.kind === "read" ? read.value : [];
      for (const position of positions) {
        expect(distanceMeters(position, CHRISTCHURCH)).toBeLessThan(
          DEMO_RADIUS_METERS,
        );
        expect(position.latitude).toBeLessThan(SOUTHERN_LATITUDE_LIMIT);
      }
    }
  });

  it("has empty days among its weekends", async () => {
    const source = roadDay();
    const states = await Promise.all(
      calendarDateRange(
        unsafeCalendarDate(2026, 9, 1),
        unsafeCalendarDate(2026, 11, 30),
      )
        .filter((date) => isoWeekday(date) === 7)
        .map(
          async (date) =>
            (await source.execute(formatCalendarDate(date))).state,
        ),
    );

    expect(states).toContain("empty");
    expect(states).toContain("ready");
  });

  it("stops at the current moment", async () => {
    const early = new FixedClock(new Date("2026-12-14T06:00:00Z"));
    const before = await roadDay(early).execute("2026-12-14");
    const later = ready(await roadDay().execute("2026-12-14"));

    expect(before.state).toBe("empty");
    for (const stop of later.stops) {
      expect(stop.leftAt.getTime()).toBeLessThanOrEqual(AFTERNOON.getTime());
    }
    expect(
      later.periods.week.days
        .slice(1)
        .every((entry) => entry.distanceMeters === 0),
    ).toBe(true);
  });

  it("gives statistics for this year and the year before, in whole kilometres", async () => {
    const read = await new DemoRoadSource(
      new FixedClock(AFTERNOON),
    ).yearStats();
    const stats = read.kind === "read" ? read.value : [];

    expect(stats.map((year) => year.year)).toEqual([2026, 2025]);
    expect(stats[1]?.monthKm.every((kilometres) => kilometres > 100)).toBe(
      true,
    );
    expect(stats[1]?.distanceKm).toBeGreaterThanOrEqual(
      stats[1]?.monthKm.reduce((sum, kilometres) => sum + kilometres, 0) ?? 0,
    );
  });

  it("is chosen for the demo, and Dawarich only with both settings", () => {
    const clock = new FixedClock(AFTERNOON);

    expect(
      createRoadSource({
        mode: "demo",
        dawarichUrl: null,
        dawarichApiKey: null,
        clock,
      })?.name,
    ).toBe("demo");
    expect(
      createRoadSource({
        mode: "dawarich",
        dawarichUrl: "http://dawarich.test:3000",
        dawarichApiKey: null,
        clock,
      }),
    ).toBeNull();
    expect(
      createRoadSource({
        mode: "dawarich",
        dawarichUrl: "http://dawarich.test:3000",
        dawarichApiKey: "fake-key",
        clock,
      })?.name,
    ).toBe("dawarich");
  });
});
