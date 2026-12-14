import { describe, expect, it } from "vitest";
import { type RoadVisit, roadStops, stopName } from "./road-stops.js";

function visit(changes: Partial<RoadVisit>): RoadVisit {
  return {
    arrivedAt: new Date("2026-12-14T07:05:00Z"),
    leftAt: new Date("2026-12-14T15:30:00Z"),
    displayName: "Harbourline Depot",
    locationLabel: "Woolston",
    hasPlace: true,
    coordinates: { latitude: -43.553012, longitude: 172.683421 },
    ...changes,
  };
}

describe("the name of a stop", () => {
  it("is the name Dawarich shows for a visit at a place", () => {
    expect(stopName(visit({}))).toBe("Harbourline Depot");
  });

  it("is the location label, then nothing, for a visit without a place", () => {
    expect(
      stopName(visit({ hasPlace: false, displayName: "Kept aside" })),
    ).toBe("Woolston");
    expect(
      stopName(visit({ hasPlace: false, locationLabel: null })),
    ).toBeNull();
    expect(
      stopName(visit({ hasPlace: false, locationLabel: "  " })),
    ).toBeNull();
  });

  it.each(["Suggested place", "Unknown Location"])(
    "replaces the default name %s by the location label, then nothing",
    (defaultName) => {
      expect(stopName(visit({ displayName: defaultName }))).toBe("Woolston");
      expect(
        stopName(visit({ displayName: defaultName, locationLabel: null })),
      ).toBeNull();
      expect(
        stopName(
          visit({
            hasPlace: false,
            displayName: null,
            locationLabel: defaultName,
          }),
        ),
      ).toBeNull();
    },
  );
});

describe("the stops of a day", () => {
  it("are every visit in the order of arrival, named when they have a place", () => {
    const stops = roadStops([
      visit({
        arrivedAt: new Date("2026-12-14T16:02:00Z"),
        leftAt: new Date("2026-12-14T16:31:00Z"),
        displayName: "Southgate Charging Hub",
      }),
      visit({}),
      visit({
        arrivedAt: new Date("2026-12-14T12:10:00Z"),
        leftAt: new Date("2026-12-14T12:25:00Z"),
        hasPlace: false,
        locationLabel: null,
        coordinates: null,
      }),
    ]);

    expect(stops).toEqual([
      {
        name: "Harbourline Depot",
        named: true,
        arrivedAt: new Date("2026-12-14T07:05:00Z"),
        leftAt: new Date("2026-12-14T15:30:00Z"),
        coordinates: { latitude: -43.55301, longitude: 172.68342 },
      },
      {
        name: null,
        named: false,
        arrivedAt: new Date("2026-12-14T12:10:00Z"),
        leftAt: new Date("2026-12-14T12:25:00Z"),
        coordinates: null,
      },
      {
        name: "Southgate Charging Hub",
        named: true,
        arrivedAt: new Date("2026-12-14T16:02:00Z"),
        leftAt: new Date("2026-12-14T16:31:00Z"),
        coordinates: { latitude: -43.55301, longitude: 172.68342 },
      },
    ]);
  });
});
