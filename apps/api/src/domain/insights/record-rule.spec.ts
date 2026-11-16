import { describe, expect, it } from "vitest";
import {
  MONDAY_16_NOVEMBER,
  dailySeries,
  repeated,
  weeklySeries,
  withLastInProgress,
} from "../../../test/insight-series.js";
import { addDays } from "../calendar/calendar-date.js";
import {
  COFFEE,
  RESTING_HEART_RATE,
  RUNNING_DISTANCE,
  SLEEP_SCORE,
  STEPS,
} from "./chart-metrics.js";
import { recordFacts, recordMinimum, recordSpan } from "./record-rule.js";

describe("recordSpan", () => {
  it("is nothing without a value", () => {
    expect(recordSpan([], "high")).toBe(0);
  });

  it("counts the latest values the last one beats, itself included", () => {
    expect(recordSpan([80, 60, 70, 79], "high")).toBe(3);
    expect(recordSpan([80, 60, 70, 79], "low")).toBe(1);
    expect(recordSpan([40, 60, 70, 58], "low")).toBe(3);
  });

  it("stops at an earlier value that is equal", () => {
    expect(recordSpan([79, 60, 79], "high")).toBe(2);
    expect(recordSpan([58, 70, 58], "low")).toBe(2);
  });

  it("covers every value when none is at least as good", () => {
    expect(recordSpan([60, 61, 62], "high")).toBe(3);
  });
});

describe("recordMinimum", () => {
  it("asks for seven days, nights or weigh-ins and four weeks", () => {
    expect(recordMinimum(SLEEP_SCORE)).toBe(7);
    expect(recordMinimum(STEPS)).toBe(7);
    expect(recordMinimum(RUNNING_DISTANCE)).toBe(4);
  });
});

describe("recordFacts over nights", () => {
  it("has no record when the latest night is the best of six", () => {
    const sixNights = dailySeries([90, 50, 51, 52, 53, 54, 79]);

    expect(recordFacts(sixNights, SLEEP_SCORE)).toEqual([]);
  });

  it("is a good record when the latest night is the best of seven", () => {
    const series = dailySeries([90, 50, 51, 52, 53, 54, 55, 79]);

    expect(recordFacts(series, SLEEP_SCORE)).toEqual([
      {
        rule: "record",
        point: series.at(-1),
        tone: "good",
        direction: "high",
        periods: 7,
      },
    ]);
  });

  it("is a bad record when the latest night is the lowest of seven", () => {
    const series = dailySeries([40, 70, 71, 72, 73, 74, 75, 58]);

    expect(recordFacts(series, SLEEP_SCORE)).toEqual([
      {
        rule: "record",
        point: series.at(-1),
        tone: "bad",
        direction: "low",
        periods: 7,
      },
    ]);
  });

  it("counts values, so a night without a score is skipped", () => {
    const series = dailySeries([90, 50, null, 51, 52, null, 53, 54, 55, 79]);

    expect(recordFacts(series, SLEEP_SCORE)[0]?.periods).toBe(7);
  });
});

describe("recordFacts and polarity", () => {
  it("reads a low resting heart rate as good and a high one as bad", () => {
    const low = dailySeries([...repeated(58, 7), 52]);
    const high = dailySeries([...repeated(58, 7), 64]);

    expect(recordFacts(low, RESTING_HEART_RATE)[0]).toMatchObject({
      tone: "good",
      direction: "low",
    });
    expect(recordFacts(high, RESTING_HEART_RATE)[0]).toMatchObject({
      tone: "bad",
      direction: "high",
    });
  });

  it("keeps a neutral metric neutral in both directions", () => {
    const most = dailySeries([...repeated(2, 7), 5]);

    expect(recordFacts(most, COFFEE)[0]).toMatchObject({
      tone: "neutral",
      direction: "high",
    });
  });
});

describe("recordFacts over weeks", () => {
  it("has no record with the best of three weeks and one with four", () => {
    const threeWeeks = weeklySeries([30000, 10000, 12000, 24000]);
    const fourWeeks = weeklySeries([30000, 10000, 12000, 14000, 24000]);

    expect(recordFacts(threeWeeks, RUNNING_DISTANCE)).toEqual([]);
    expect(recordFacts(fourWeeks, RUNNING_DISTANCE)).toEqual([
      {
        rule: "record",
        point: fourWeeks.at(-1),
        tone: "good",
        direction: "high",
        periods: 4,
      },
    ]);
  });
});

describe("recordFacts with a period in progress", () => {
  it("states a high the running day already holds", () => {
    const series = withLastInProgress(
      dailySeries([15000, ...repeated(8000, 7), 12480]),
    );

    expect(recordFacts(series, STEPS)).toEqual([
      {
        rule: "record",
        point: series.at(-1),
        tone: "good",
        direction: "high",
        periods: 8,
      },
    ]);
  });

  it("never states a low of the running day", () => {
    const series = withLastInProgress(dailySeries([...repeated(8000, 8), 300]));

    expect(recordFacts(series, STEPS)).toEqual([]);
  });

  it("falls back on the last finished day", () => {
    const series = withLastInProgress(
      dailySeries([2000, ...repeated(8000, 7), 4000, 300]),
    );
    const yesterday = series.at(-2);

    expect(recordFacts(series, STEPS)).toEqual([
      {
        rule: "record",
        point: yesterday,
        tone: "bad",
        direction: "low",
        periods: 8,
      },
    ]);
    expect(yesterday?.date).toEqual(addDays(MONDAY_16_NOVEMBER, -1));
  });
});
