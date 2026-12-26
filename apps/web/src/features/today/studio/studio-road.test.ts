import { describe, expect, it } from "vitest";
import {
  DEPOT,
  LINCOLN,
  emptyRoadDay,
  readyRoadDay,
} from "../../../../test/road-fixtures";
import { englishWording, wordingOf } from "../../../style";
import {
  HOME_RADIUS_METRES,
  metresBetween,
  roadRow,
  todayPlacesOf,
} from "./studio-road";

const DAY = "2026-11-11";
const HOME = { latitude: -43.58512, longitude: 172.57031 };
const linesFrom = (start: { latitude: number; longitude: number }) => [
  [start, { latitude: DEPOT.latitude ?? 0, longitude: DEPOT.longitude ?? 0 }],
];

describe("metresBetween", () => {
  it("measures a short distance on the sphere", () => {
    const north = {
      latitude: HOME.latitude + 0.001,
      longitude: HOME.longitude,
    };
    expect(metresBetween(HOME, north)).toBeCloseTo(111.2, 0);
    expect(metresBetween(HOME, HOME)).toBe(0);
  });
});

describe("todayPlacesOf", () => {
  it("gives one marker per place, the named ones with their name", () => {
    const places = todayPlacesOf(
      linesFrom(HOME),
      [DEPOT, LINCOLN, { ...DEPOT, arrivedAt: "2026-11-11T15:00:00.000Z" }],
      englishWording,
    );
    expect(places.map(({ name, home }) => [name, home])).toEqual([
      ["Home", true],
      ["Harbourline Depot", false],
      [null, false],
    ]);
  });

  it("makes the stop at the start of the track home, keeping its name", () => {
    const near = {
      latitude: (DEPOT.latitude ?? 0) + 0.0008,
      longitude: DEPOT.longitude ?? 0,
    };
    expect(
      metresBetween(near, {
        latitude: DEPOT.latitude ?? 0,
        longitude: DEPOT.longitude ?? 0,
      }),
    ).toBeLessThan(HOME_RADIUS_METRES);
    const places = todayPlacesOf(
      linesFrom(near),
      [DEPOT, LINCOLN],
      englishWording,
    );
    expect(places.map(({ name, home }) => [name, home])).toEqual([
      ["Harbourline Depot", true],
      [null, false],
    ]);
  });

  it("adds a home marker when no stop lies within 150 m of the start", () => {
    const far = {
      latitude: (DEPOT.latitude ?? 0) + 0.0015,
      longitude: DEPOT.longitude ?? 0,
    };
    const places = todayPlacesOf(linesFrom(far), [DEPOT], wordingOf("fr"));
    expect(places.map(({ name, home }) => [name, home])).toEqual([
      ["Domicile", true],
      ["Harbourline Depot", false],
    ]);
    expect(places[0]).toMatchObject(far);
  });

  it("has no home without a track", () => {
    expect(
      todayPlacesOf([], [DEPOT], englishWording).some((place) => place.home),
    ).toBe(false);
  });
});

describe("roadRow", () => {
  it("gives the distance, the time driving, the stops, the week bars and the totals", () => {
    const row = roadRow(readyRoadDay(DAY), englishWording);
    expect(
      row.figures.map(({ value, unit, label }) => [value, unit, label]),
    ).toEqual([
      ["65.2", "km", "on the road"],
      ["1 h 12 min", null, "driving"],
      ["2", null, "stops"],
    ]);
    expect(row.bars).toHaveLength(7);
    expect(
      row.bars.filter((bar) => bar.highlighted).map((bar) => bar.key),
    ).toEqual([DAY]);
    expect(row.totals).toEqual([
      { key: "week", name: "Week", distance: "200 km" },
      { key: "month", name: "Month", distance: "614 km" },
      { key: "year", name: "Year", distance: "14,188 km" },
    ]);
  });

  it("says one stop in the singular", () => {
    const row = roadRow(readyRoadDay(DAY, { stops: [DEPOT] }), englishWording);
    expect(row.figures[2]).toMatchObject({ value: "1", label: "stop" });
  });

  it("keeps the week, the month and the year on a day without a drive", () => {
    const row = roadRow(emptyRoadDay(DAY), englishWording);
    expect(row.figures).toEqual([]);
    expect(row.bars).toHaveLength(7);
    expect(row.totals.map((total) => total.distance)).toEqual([
      "200 km",
      "614 km",
      "14,188 km",
    ]);
  });
});
