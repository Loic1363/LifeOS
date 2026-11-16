import { describe, expect, it } from "vitest";
import {
  SUNDAY_15_NOVEMBER,
  dailySeries,
  fullWeeks,
  withLastInProgress,
} from "../../../test/insight-series.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  RESTING_HEART_RATE,
  RUNNING_DISTANCE,
  SLEEP_SCORE,
  STEPS,
} from "./chart-metrics.js";
import { weekFacts, weekMeans } from "./week-rule.js";

const WEDNESDAY = unsafeCalendarDate(2026, 11, 18);
const THURSDAY = unsafeCalendarDate(2026, 11, 19);

describe("weekMeans", () => {
  it("is the mean of the days with a value in each ISO week", () => {
    const series = dailySeries(
      [60, 60, 60, 60, 60, 60, 60, 80, 80, 80, 80, 70, 70, 70],
      SUNDAY_15_NOVEMBER,
    );

    expect(weekMeans(series).map((week) => week.mean)).toEqual([
      60,
      (80 * 4 + 70 * 3) / 7,
    ]);
    expect(weekMeans(series).at(-1)?.lastPoint.date).toEqual(
      SUNDAY_15_NOVEMBER,
    );
  });

  it("leaves out a week with fewer than four values", () => {
    const series = dailySeries(
      [60, 60, 60, null, null, null, null, 80, 80, 80, 80, null, null, null],
      SUNDAY_15_NOVEMBER,
    );

    expect(weekMeans(series).map((week) => week.mean)).toEqual([80]);
  });
});

describe("weekFacts", () => {
  it("has no fact for the best of three weeks and one for four", () => {
    const threeWeeks = dailySeries(fullWeeks([60, 65, 80]), SUNDAY_15_NOVEMBER);
    const fourWeeks = dailySeries(
      fullWeeks([70, 60, 65, 80]),
      SUNDAY_15_NOVEMBER,
    );

    expect(weekFacts(threeWeeks, SLEEP_SCORE, WEDNESDAY)).toEqual([]);
    expect(weekFacts(fourWeeks, SLEEP_SCORE, WEDNESDAY)).toEqual([
      {
        rule: "week",
        point: fourWeeks.at(-1),
        tone: "good",
        direction: "high",
        weeks: 4,
      },
    ]);
  });

  it("counts back to the last week at least as good", () => {
    const series = dailySeries(
      fullWeeks([80, 60, 61, 62, 63, 64, 70]),
      SUNDAY_15_NOVEMBER,
    );

    expect(weekFacts(series, SLEEP_SCORE, WEDNESDAY)[0]?.weeks).toBe(6);
  });

  it("is about the last complete week while the current one holds three values", () => {
    const series = dailySeries(
      [...fullWeeks([70, 60, 65, 80]), 20, 20, 20],
      WEDNESDAY,
    );

    expect(weekFacts(series, SLEEP_SCORE, WEDNESDAY)[0]?.point.date).toEqual(
      SUNDAY_15_NOVEMBER,
    );
  });

  it("is about the current week once it holds four values", () => {
    const series = dailySeries(
      [...fullWeeks([70, 60, 65, 80]), 20, 20, 20, 20],
      THURSDAY,
    );

    expect(weekFacts(series, SLEEP_SCORE, THURSDAY)).toEqual([
      {
        rule: "week",
        point: series.at(-1),
        tone: "bad",
        direction: "low",
        weeks: 5,
      },
    ]);
  });

  it("marks the last day of the week that has a value", () => {
    const series = dailySeries(
      [...fullWeeks([70, 60, 65]), 80, 80, 80, 80, 80, null, null],
      SUNDAY_15_NOVEMBER,
    );

    expect(weekFacts(series, SLEEP_SCORE, WEDNESDAY)[0]?.point.date).toEqual(
      addDays(SUNDAY_15_NOVEMBER, -2),
    );
  });

  it("is good for a low week when lower is better", () => {
    const series = dailySeries(
      fullWeeks([50, 58, 57, 56, 52]),
      SUNDAY_15_NOVEMBER,
    );

    expect(weekFacts(series, RESTING_HEART_RATE, WEDNESDAY)[0]).toMatchObject({
      tone: "good",
      direction: "low",
      weeks: 4,
    });
  });

  it("has nothing when neither the current nor the last week counts", () => {
    const series = dailySeries(
      fullWeeks([70, 60, 65, 80]),
      addDays(SUNDAY_15_NOVEMBER, -7),
    );

    expect(weekFacts(series, SLEEP_SCORE, WEDNESDAY)).toEqual([]);
  });

  it("leaves the running day out of its week", () => {
    const series = withLastInProgress(
      dailySeries(
        [...fullWeeks([7000, 6000, 6500, 8000]), 9000, 9000, 9000, 100],
        THURSDAY,
      ),
    );

    expect(weekFacts(series, STEPS, THURSDAY)[0]?.point.date).toEqual(
      SUNDAY_15_NOVEMBER,
    );
  });

  it("does not apply to a weekly chart", () => {
    const series = dailySeries(fullWeeks([70, 60, 65, 80]), SUNDAY_15_NOVEMBER);

    expect(weekFacts(series, RUNNING_DISTANCE, WEDNESDAY)).toEqual([]);
  });
});
