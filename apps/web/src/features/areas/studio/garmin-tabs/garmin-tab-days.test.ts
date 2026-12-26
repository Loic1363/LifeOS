import { describe, expect, it } from "vitest";
import { emptyGarminDay } from "../../../../../test/fake-garmin-api";
import {
  averageBefore,
  byDateOf,
  datesEndingOn,
  higherIsBrighterLevel,
  latestReading,
  lowerIsBrighterLevel,
  mondaysEndingWith,
  quartileBandsOf,
  readSteps,
  rollingAverageOn,
  signedTextOf,
  stressLevelOf,
  toneOf,
} from "./garmin-tab-days";

const TODAY = "2026-12-26";

const withSteps = (date: string, steps: number | null) => ({
  ...emptyGarminDay(date),
  steps,
});

describe("the days of a Garmin tab", () => {
  it("lists the dates of a window, oldest first, ending on the given day", () => {
    expect(datesEndingOn(TODAY, 3)).toEqual([
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ]);
    expect(datesEndingOn(TODAY, 0)).toEqual([]);
  });

  it("averages the latest values before a day, leaving that day and missing days out", () => {
    const days = [
      withSteps("2026-12-22", 4000),
      withSteps("2026-12-23", null),
      withSteps("2026-12-25", 8000),
      withSteps(TODAY, 20000),
    ];

    expect(averageBefore(days, TODAY, readSteps)).toEqual({
      value: 6000,
      days: 2,
    });
    expect(averageBefore(days, TODAY, readSteps, 1)).toEqual({
      value: 8000,
      days: 1,
    });
    expect(averageBefore([], TODAY, readSteps)).toBeNull();
  });

  it("keeps the 30 latest values only", () => {
    const days = datesEndingOn("2026-12-25", 40).map((date, index) =>
      withSteps(date, index < 10 ? 0 : 100),
    );

    expect(averageBefore(days, TODAY, readSteps)).toEqual({
      value: 100,
      days: 30,
    });
  });

  it("finds the latest reading up to a day", () => {
    const days = [
      withSteps("2026-12-20", 10),
      withSteps("2026-12-24", 30),
      withSteps(TODAY, null),
    ];

    expect(latestReading(days, TODAY, readSteps)).toEqual({
      date: "2026-12-24",
      value: 30,
    });
    expect(latestReading([], TODAY, readSteps)).toBeNull();
  });

  it("averages the 7 days ending on a day, over the days recorded", () => {
    const byDate = byDateOf([
      withSteps("2026-12-19", 1000),
      withSteps("2026-12-20", 3000),
      withSteps(TODAY, 5000),
    ]);

    expect(rollingAverageOn(byDate, TODAY, readSteps)).toBe(4000);
    expect(rollingAverageOn(byDate, "2026-12-25", readSteps)).toBe(2000);
    expect(rollingAverageOn(byDate, "2026-12-18", readSteps)).toBeNull();
  });

  it("cuts values into quarters, even with few values", () => {
    expect(quartileBandsOf([])).toBeNull();
    expect(quartileBandsOf([52])).toEqual([52, 52, 52]);
    expect(quartileBandsOf([54, 50])).toEqual([50, 50, 54]);
    expect(quartileBandsOf([50, 51, 52, 53, 54, 55, 56, 57])).toEqual([
      51, 53, 55,
    ]);
  });

  it("gives the brightest level to the lowest quarter when lower is better", () => {
    const bands = [51, 53, 55] as const;

    expect(
      [50, 52, 54, 58].map((value) => lowerIsBrighterLevel(value, bands)),
    ).toEqual([4, 3, 2, 1]);
    expect(lowerIsBrighterLevel(52, [52, 52, 52])).toBe(4);
    expect(lowerIsBrighterLevel(53, [52, 52, 52])).toBe(1);
  });

  it("gives the brightest level to the highest band when higher is better", () => {
    const bands = [7000, 9000, 11000] as const;

    expect(
      [6999, 7000, 9000, 11000].map((value) =>
        higherIsBrighterLevel(value, bands),
      ),
    ).toEqual([1, 2, 3, 4]);
  });

  it("follows Garmin's stress levels", () => {
    expect([0, 25, 26, 50, 51, 75, 76, 100].map(stressLevelOf)).toEqual([
      "rest",
      "rest",
      "low",
      "low",
      "medium",
      "medium",
      "high",
      "high",
    ]);
  });

  it("lists the Mondays of the weeks ending with the current one", () => {
    expect(mondaysEndingWith(TODAY, 3)).toEqual([
      "2026-12-07",
      "2026-12-14",
      "2026-12-21",
    ]);
  });

  it("tells a better from a worse change by the polarity", () => {
    expect(toneOf(3, "higher")).toBe("better");
    expect(toneOf(3, "lower")).toBe("worse");
    expect(toneOf(-2, "lower")).toBe("better");
    expect(toneOf(0, "lower")).toBe("even");
    expect(signedTextOf(-4, "4")).toBe("\u22124");
    expect(signedTextOf(4, "4")).toBe("+4");
    expect(signedTextOf(0, "0")).toBe("0");
  });
});
