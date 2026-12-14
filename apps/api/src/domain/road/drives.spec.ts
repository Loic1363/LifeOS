import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type Drive,
  NO_FIGURES,
  dailyFigures,
  figuresOn,
  figuresWithin,
  totalOf,
} from "./drives.js";
import { dayRange, weekPeriodOf } from "./road-periods.js";

const MONDAY = unsafeCalendarDate(2026, 12, 14);
const TUESDAY = unsafeCalendarDate(2026, 12, 15);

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

const MORNING = drive(
  "2026-12-14T06:40:00Z",
  "2026-12-14T07:05:00Z",
  18_420,
  1_500,
);
const EVENING = drive(
  "2026-12-14T16:10:00Z",
  "2026-12-14T16:41:00Z",
  19_030,
  1_860,
);
const ACROSS_MIDNIGHT = drive(
  "2026-12-14T22:30:00Z",
  "2026-12-14T23:30:00Z",
  60_000,
  3_600,
);

describe("the figures of a day", () => {
  it("adds Dawarich's distance and duration of every drive inside the day", () => {
    expect(figuresWithin([MORNING, EVENING], dayRange(MONDAY))).toEqual({
      distanceMeters: 37_450,
      durationSeconds: 3_360,
      drives: 2,
    });
  });

  it("shares a drive across midnight between the two days by its time", () => {
    expect(figuresWithin([ACROSS_MIDNIGHT], dayRange(MONDAY))).toEqual({
      distanceMeters: 30_000,
      durationSeconds: 1_800,
      drives: 1,
    });
    expect(figuresWithin([ACROSS_MIDNIGHT], dayRange(TUESDAY))).toEqual({
      distanceMeters: 30_000,
      durationSeconds: 1_800,
      drives: 1,
    });
  });

  it("counts a drive without length on the day it starts", () => {
    const instant = drive("2026-12-14T09:00:00Z", "2026-12-14T09:00:00Z", 0, 0);

    expect(figuresWithin([instant], dayRange(MONDAY)).drives).toBe(1);
    expect(figuresWithin([instant], dayRange(TUESDAY)).drives).toBe(0);
  });

  it("gives nothing for a day without drives", () => {
    expect(figuresWithin([MORNING], dayRange(TUESDAY))).toEqual(NO_FIGURES);
  });
});

describe("the figures of a period, day by day", () => {
  const week = dailyFigures(
    [MORNING, EVENING, ACROSS_MIDNIGHT],
    weekPeriodOf(TUESDAY),
  );

  it("gives seven days from Monday, empty days included", () => {
    expect(week.map((day) => formatCalendarDate(day.date))).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    expect(figuresOn(week, MONDAY).distanceMeters).toBe(67_450);
    expect(figuresOn(week, TUESDAY).distanceMeters).toBe(30_000);
    expect(figuresOn(week, unsafeCalendarDate(2026, 12, 16))).toMatchObject({
      distanceMeters: 0,
      durationSeconds: 0,
      drives: 0,
    });
  });

  it("adds up to every drive once", () => {
    expect(totalOf(week)).toEqual({
      distanceMeters: 97_450,
      durationSeconds: 6_960,
    });
  });

  it("answers nothing for a day outside the period", () => {
    expect(figuresOn(week, unsafeCalendarDate(2026, 12, 21))).toEqual(
      NO_FIGURES,
    );
  });
});
