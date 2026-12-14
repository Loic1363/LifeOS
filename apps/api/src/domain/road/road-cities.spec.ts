import { describe, expect, it } from "vitest";
import { citiesPassed } from "./road-cities.js";
import type { RoadPosition } from "./track-lines.js";

function at(
  time: string,
  city: string | null,
  country: string | null = "New Zealand",
): RoadPosition {
  return {
    at: new Date(`2026-12-14T${time}Z`),
    latitude: -43.5,
    longitude: 172.6,
    trackId: 1,
    city,
    country,
  };
}

describe("the cities of a day", () => {
  it("lists each city once, in the order it was first passed", () => {
    expect(
      citiesPassed([
        at("08:10:00", "Rangiora"),
        at("07:00:00", "Christchurch"),
        at("07:40:00", "Kaiapoi"),
        at("08:30:00", "Kaiapoi"),
        at("09:00:00", "Christchurch"),
      ]),
    ).toEqual([
      { name: "Christchurch", country: "New Zealand" },
      { name: "Kaiapoi", country: "New Zealand" },
      { name: "Rangiora", country: "New Zealand" },
    ]);
  });

  it("skips points without a city and keeps a city without a country", () => {
    expect(
      citiesPassed([
        at("07:00:00", null),
        at("07:05:00", "  "),
        at("07:10:00", " Lincoln ", ""),
      ]),
    ).toEqual([{ name: "Lincoln", country: null }]);
  });

  it("tells apart two cities of the same name in two countries", () => {
    expect(
      citiesPassed([
        at("07:00:00", "Richmond", "New Zealand"),
        at("07:10:00", "Richmond", "Australia"),
      ]),
    ).toHaveLength(2);
  });
});
