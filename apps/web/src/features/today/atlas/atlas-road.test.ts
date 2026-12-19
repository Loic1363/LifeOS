import { describe, expect, it } from "vitest";
import {
  DEPOT,
  INSTALLED_MAP,
  LINCOLN,
  emptyRoadDay,
  readyRoadDay,
} from "../../../../test/road-fixtures";
import { formatTime, englishWording } from "../../../style";
import {
  drivesText,
  mapBackgroundOf,
  placesOf,
  roadView,
  stopTimes,
  type RoadAnswer,
} from "./atlas-road";

const DAY = "2026-11-11";
const timeOf = (instant: string): string => formatTime(new Date(instant));

const WAITING: RoadAnswer = {
  day: undefined,
  failed: false,
  knownNotConfigured: false,
  today: DAY,
};

describe("roadView", () => {
  it("waits, unless road data is known not to be configured", () => {
    expect(roadView(WAITING, englishWording)).toEqual({ state: "loading" });
    expect(
      roadView({ ...WAITING, knownNotConfigured: true }, englishWording),
    ).toEqual({
      state: "hidden",
    });
  });

  it("is hidden when road data is not configured, and shown as soon as it is", () => {
    expect(
      roadView(
        { ...WAITING, day: { state: "not_configured", date: DAY } },
        englishWording,
      ),
    ).toEqual({ state: "hidden" });
    expect(
      roadView(
        {
          ...WAITING,
          day: emptyRoadDay(DAY),
          knownNotConfigured: true,
        },
        englishWording,
      ).state,
    ).toBe("empty");
  });

  it("says the same quiet line for an unavailable source and for no answer, without the reason", () => {
    const unavailable = {
      state: "unavailable",
      message: "Road data could not be read",
    };

    expect(
      roadView(
        {
          ...WAITING,
          day: { state: "unavailable", date: DAY, reason: "key_refused" },
        },
        englishWording,
      ),
    ).toEqual(unavailable);
    expect(roadView({ ...WAITING, failed: true }, englishWording)).toEqual(
      unavailable,
    );
  });

  it("names an empty day, today or another one, and keeps its periods", () => {
    const today = roadView(
      { ...WAITING, day: emptyRoadDay(DAY) },
      englishWording,
    );

    expect(today).toMatchObject({
      state: "empty",
      message: "No drive today",
      periods: { week: "Week 46" },
    });
    expect(
      roadView({ ...WAITING, day: emptyRoadDay("2026-11-10") }, englishWording),
    ).toMatchObject({ message: "No drive this day" });
  });

  it("gives the figures, the stops and the periods of a ready day", () => {
    const view = roadView(
      { ...WAITING, day: readyRoadDay(DAY) },
      englishWording,
    );

    expect(view).toMatchObject({
      state: "ready",
      figures: "65.2 km · 1 h 12 min",
      drives: "3 drives",
      stops: [
        {
          name: "Harbourline Depot",
          named: true,
          times: `${timeOf(DEPOT.arrivedAt)} to ${timeOf(DEPOT.leftAt)}`,
        },
        { name: "Lincoln", named: false },
      ],
      periods: {
        totals: [
          { name: "November 2026", distance: "614 km" },
          { name: "2026", distance: "14,188 km" },
        ],
      },
    });
    const days = view.state === "ready" ? view.periods.days : [];
    expect(days.map((day) => day.text)).toEqual([
      "Mon, 79.1 km",
      "Tue, 46.2 km",
      "Wed, 54.7 km",
      "Thu, 20.3 km",
      "Fri, 0 m",
      "Sat, 0 m",
      "Sun, 0 m",
    ]);
    expect(
      days.filter((day) => day.highlighted).map((day) => day.label),
    ).toEqual(["Wed"]);
  });

  it("gives the map its lines and one place per stop", () => {
    const view = roadView(
      {
        ...WAITING,
        day: readyRoadDay(DAY, { stops: [DEPOT, LINCOLN, DEPOT] }),
      },
      englishWording,
    );

    expect(view.state === "ready" && view.route).toMatchObject({
      label: "Map of the day's track and 2 places where you stopped",
      places: [
        { latitude: -43.55301, longitude: 172.68342 },
        { latitude: -43.64003, longitude: 172.48612 },
      ],
    });
    expect(view.state === "ready" && view.route?.lines[0]?.[0]).toEqual({
      latitude: -43.58512,
      longitude: 172.57031,
    });
    expect(view.state === "ready" && view.stops).toHaveLength(3);
  });

  it("has no map for a ready day without a track", () => {
    const view = roadView(
      {
        ...WAITING,
        day: readyRoadDay(DAY, { track: { lines: [] }, stops: [] }),
      },
      englishWording,
    );

    expect(view.state === "ready" && view.route).toBeNull();
  });
});

describe("a stop", () => {
  it("without any name is a muted Stop", () => {
    const view = roadView(
      {
        ...WAITING,
        day: readyRoadDay(DAY, {
          stops: [{ ...LINCOLN, name: null, latitude: null, longitude: null }],
        }),
      },
      englishWording,
    );

    expect(view.state === "ready" && view.stops[0]).toMatchObject({
      name: "Stop",
      named: false,
    });
  });

  it("left on another day names that day", () => {
    const leftAt = "2026-11-12T11:00:00.000Z";

    expect(
      stopTimes(
        { ...DEPOT, arrivedAt: "2026-11-11T11:00:00.000Z", leftAt },
        englishWording,
      ),
    ).toMatch(/^\d{2}:\d{2} to Thu \d{2}:\d{2}$/);
  });
});

describe("placesOf", () => {
  it("leaves out the stops without a position and merges those a few meters apart", () => {
    expect(
      placesOf([
        DEPOT,
        { ...DEPOT, latitude: -43.55302 },
        { ...LINCOLN, latitude: null },
      ]),
    ).toEqual([{ latitude: -43.55301, longitude: 172.68342 }]);
  });
});

describe("the small texts", () => {
  it("count the drives and the stops left", () => {
    expect(
      [0, 1, 4].map((drives) => drivesText(drives, englishWording)),
    ).toEqual(["No drive", "1 drive", "4 drives"]);
    expect(englishWording.messages.today.road.showMore(3)).toBe("Show 3 more");
  });
});

describe("mapBackgroundOf", () => {
  it("asks this LifeOS for the tiles of the installed map, or has no background", () => {
    expect(mapBackgroundOf(INSTALLED_MAP, "http://lifeos.test")).toEqual({
      tiles: "http://lifeos.test/api/road/map/tiles/{z}/{x}/{y}?version=v1",
      minZoom: 0,
      maxZoom: 12,
      bounds: { west: 172, south: -43.85, east: 173.1, north: -43.1 },
    });
    expect(
      mapBackgroundOf({ state: "missing" }, "http://lifeos.test"),
    ).toBeNull();
  });
});
