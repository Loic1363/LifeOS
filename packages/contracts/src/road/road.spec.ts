import { describe, expect, it } from "vitest";
import {
  ROAD_STATES,
  ROAD_TRACK_POINTS_MAX,
  ROAD_UNAVAILABLE_REASONS,
  roadDayResponseSchema,
} from "./road.js";

const WEEK = {
  isoWeek: "2026-W51",
  days: [
    "2026-12-14",
    "2026-12-15",
    "2026-12-16",
    "2026-12-17",
    "2026-12-18",
    "2026-12-19",
    "2026-12-20",
  ].map((date) => ({ date, distanceMeters: 0, durationSeconds: 0 })),
};

const PERIODS = {
  week: WEEK,
  month: { month: "2026-12", distanceMeters: 41_250, durationSeconds: 3_120 },
  year: { year: 2026, distanceMeters: 1_204_000 },
};

const READY = {
  state: "ready",
  date: "2026-12-14",
  source: "demo",
  day: { distanceMeters: 41_250, durationSeconds: 3_120, drives: 2 },
  track: {
    lines: [
      [
        [-43.58512, 172.57031],
        [-43.55301, 172.68342],
      ],
    ],
  },
  stops: [
    {
      name: "Harbourline Depot",
      named: true,
      arrivedAt: "2026-12-14T06:52:00.000Z",
      leftAt: "2026-12-14T15:31:00.000Z",
      latitude: -43.55301,
      longitude: 172.68342,
    },
    {
      name: null,
      named: false,
      arrivedAt: "2026-12-14T16:02:00.000Z",
      leftAt: "2026-12-14T16:20:00.000Z",
      latitude: null,
      longitude: null,
    },
  ],
  cities: [{ name: "Christchurch", country: "New Zealand" }],
  ...PERIODS,
};

describe("roadDayResponseSchema", () => {
  it("knows the four states and the reasons of an unavailable source", () => {
    expect(ROAD_STATES).toEqual([
      "ready",
      "empty",
      "not_configured",
      "unavailable",
    ]);
    expect(ROAD_UNAVAILABLE_REASONS).toEqual([
      "unreachable",
      "timed_out",
      "key_refused",
      "refused",
      "server_error",
      "unexpected_response",
    ]);
  });

  it("accepts a ready day with its figures, track, stops, cities and periods", () => {
    expect(roadDayResponseSchema.parse(READY)).toEqual(READY);
  });

  it("accepts an empty day with the week, the month and the year", () => {
    const empty = {
      state: "empty",
      date: "2026-12-13",
      source: "dawarich",
      ...PERIODS,
    };

    expect(roadDayResponseSchema.parse(empty)).toEqual(empty);
  });

  it("accepts a day without settings and an unavailable day with its reason only", () => {
    expect(
      roadDayResponseSchema.parse({
        state: "not_configured",
        date: "2026-12-14",
      }),
    ).toEqual({ state: "not_configured", date: "2026-12-14" });
    expect(
      roadDayResponseSchema.parse({
        state: "unavailable",
        date: "2026-12-14",
        reason: "key_refused",
      }),
    ).toEqual({
      state: "unavailable",
      date: "2026-12-14",
      reason: "key_refused",
    });
  });

  it("refuses a track above its point bound", () => {
    const line = Array.from(
      { length: ROAD_TRACK_POINTS_MAX + 1 },
      (_, index) => [-43.5 - index / 100_000, 172.6],
    );

    expect(
      roadDayResponseSchema.safeParse({ ...READY, track: { lines: [line] } })
        .success,
    ).toBe(false);
  });

  it.each([
    ["an unknown state", { state: "loading" }],
    ["an unknown source", { source: "gpx" }],
    ["a week of six days", { week: { ...WEEK, days: WEEK.days.slice(1) } }],
    [
      "a month that is not YYYY-MM",
      { month: { month: "2026-13", distanceMeters: 0, durationSeconds: 0 } },
    ],
    ["a fractional distance", { day: { ...READY.day, distanceMeters: 1.5 } }],
    ["a line of one point", { track: { lines: [[[-43.5, 172.6]]] } }],
    [
      "a latitude out of range",
      {
        track: {
          lines: [
            [
              [-93, 172.6],
              [-43.5, 172.6],
            ],
          ],
        },
      },
    ],
    ["an extra field", { key: "secret" }],
  ])("refuses %s", (_, change) => {
    expect(
      roadDayResponseSchema.safeParse({ ...READY, ...change }).success,
    ).toBe(false);
  });

  it("refuses an unavailable day that carries anything beyond its reason", () => {
    expect(
      roadDayResponseSchema.safeParse({
        state: "unavailable",
        date: "2026-12-14",
        reason: "unreachable",
        detail: "answered 401",
      }).success,
    ).toBe(false);
  });
});
