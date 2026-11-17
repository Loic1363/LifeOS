import { describe, expect, it } from "vitest";
import {
  dailySeries,
  repeated,
  withLastInProgress,
} from "../../../test/insight-series.js";
import {
  COFFEE,
  RESTING_HEART_RATE,
  SLEEP_SCORE,
  STEPS,
} from "./chart-metrics.js";
import { weightMetric } from "./chart-metrics.js";
import {
  latestRun,
  sideOfAverage,
  sidesOfAverage,
  streakFacts,
} from "./streak-rule.js";

describe("sideOfAverage", () => {
  it("is above or below outside the 5 % band of the average", () => {
    expect(sideOfAverage(63.1, 60)).toBe("above");
    expect(sideOfAverage(56.9, 60)).toBe("below");
  });

  it("is on neither side within the 5 % band of the average", () => {
    expect(sideOfAverage(60, 60)).toBeNull();
    expect(sideOfAverage(61, 60)).toBeNull();
    expect(sideOfAverage(63, 60)).toBeNull();
    expect(sideOfAverage(57, 60)).toBeNull();
  });

  it("measures the band on the size of a negative average", () => {
    expect(sideOfAverage(-9.6, -10)).toBeNull();
    expect(sideOfAverage(-9.4, -10)).toBe("above");
    expect(sideOfAverage(-10.6, -10)).toBe("below");
  });
});

describe("sidesOfAverage", () => {
  it("compares every value with the average of the last thirty", () => {
    const series = dailySeries([
      ...repeated(100, 10),
      ...repeated(60, 27),
      70,
      70,
      70,
    ]);

    expect(sidesOfAverage(series).slice(-4)).toEqual([
      null,
      "above",
      "above",
      "above",
    ]);
    expect(sidesOfAverage(series)[9]).toBe("above");
  });
});

describe("latestRun", () => {
  it("is the length of the latest values on one side", () => {
    expect(latestRun(["below", "above", "above"])).toEqual({
      side: "above",
      length: 2,
    });
  });

  it("is broken by a value on neither side", () => {
    expect(latestRun(["above", null, "above"])).toEqual({
      side: "above",
      length: 1,
    });
    expect(latestRun(["above", "above", null])).toBeNull();
    expect(latestRun([])).toBeNull();
  });
});

describe("streakFacts", () => {
  it("needs three periods on one side: two are not a streak", () => {
    const two = dailySeries([...repeated(60, 8), 70, 70]);
    const three = dailySeries([...repeated(60, 7), 70, 70, 70]);

    expect(streakFacts(two, SLEEP_SCORE)).toEqual([]);
    expect(streakFacts(three, SLEEP_SCORE)).toEqual([
      {
        rule: "streak",
        point: three.at(-1),
        tone: "good",
        side: "above",
        periods: 3,
      },
    ]);
  });

  it("counts the whole run", () => {
    const series = dailySeries([...repeated(55, 25), 66, 65, 66, 65, 64]);

    expect(streakFacts(series, SLEEP_SCORE)[0]?.periods).toBe(5);
  });

  it("is bad below the average when higher is better", () => {
    const series = dailySeries([...repeated(70, 7), 60, 60, 60]);

    expect(streakFacts(series, SLEEP_SCORE)[0]).toMatchObject({
      tone: "bad",
      side: "below",
      periods: 3,
    });
  });

  it("is good below the average when lower is better", () => {
    const series = dailySeries([...repeated(58, 7), 52, 52, 52]);

    expect(streakFacts(series, RESTING_HEART_RATE)[0]).toMatchObject({
      tone: "good",
      side: "below",
    });
  });

  it("is neutral for a neutral metric", () => {
    const series = dailySeries([...repeated(2, 7), 4, 4, 4]);

    expect(streakFacts(series, COFFEE)[0]?.tone).toBe("neutral");
  });

  it("skips missing periods without breaking the run", () => {
    const series = dailySeries([...repeated(60, 7), 70, null, 70, null, 70]);

    expect(streakFacts(series, SLEEP_SCORE)[0]?.periods).toBe(3);
  });
});

describe("streakFacts and the 5 % band", () => {
  it("counts only the values outside the band of the average", () => {
    const series = dailySeries([...repeated(60, 27), 70, 62, 70, 70]);

    expect(streakFacts(series, SLEEP_SCORE)).toEqual([]);
    expect(
      streakFacts(
        dailySeries([...repeated(60, 27), 62, 70, 70, 70]),
        SLEEP_SCORE,
      ),
    ).toMatchObject([{ side: "above", periods: 3 }]);
  });

  it("is not a streak when the latest values stay within the band", () => {
    const series = dailySeries([...repeated(60, 27), 62, 62, 62]);

    expect(streakFacts(series, SLEEP_SCORE)).toEqual([]);
  });

  it("leaves the running day out while it is within the band above the average", () => {
    const series = withLastInProgress(
      dailySeries([...repeated(6000, 7), 9000, 9000, 9000, 7000]),
    );

    expect(streakFacts(series, STEPS)).toMatchObject([
      { side: "above", periods: 3, point: series.at(-2) },
    ]);
  });
});

describe("streakFacts with a period in progress", () => {
  it("counts the running day once it is above the average", () => {
    const series = withLastInProgress(
      dailySeries([...repeated(6000, 7), 9000, 9000, 9500]),
    );

    expect(streakFacts(series, STEPS)).toEqual([
      {
        rule: "streak",
        point: series.at(-1),
        tone: "good",
        side: "above",
        periods: 3,
      },
    ]);
  });

  it("leaves the running day out while it is not above the average", () => {
    const series = withLastInProgress(
      dailySeries([...repeated(6000, 7), 9000, 9000, 300]),
    );

    expect(streakFacts(series, STEPS)).toEqual([]);
  });

  it("drops a run below the average the running day has already broken", () => {
    const below = dailySeries([...repeated(9000, 7), 6000, 6000, 6000, 300]);

    expect(streakFacts(withLastInProgress(below), STEPS)).toEqual([
      {
        rule: "streak",
        point: below.at(-2),
        tone: "bad",
        side: "below",
        periods: 3,
      },
    ]);
    expect(
      streakFacts(
        withLastInProgress(
          dailySeries([...repeated(9000, 7), 6000, 6000, 6000, 12000]),
        ),
        STEPS,
      ),
    ).toEqual([]);
  });
});

describe("streakFacts against given sides", () => {
  const weights = dailySeries([101, 100.8, 100.9, 100.7, 100.6]);
  const metric = weightMetric("lower");

  it("is good on plan and bad behind plan", () => {
    expect(
      streakFacts(weights, metric, [null, null, "onPlan", "onPlan", "onPlan"]),
    ).toEqual([
      {
        rule: "streak",
        point: weights.at(-1),
        tone: "good",
        side: "onPlan",
        periods: 3,
      },
    ]);
    expect(
      streakFacts(weights, metric, [
        "onPlan",
        "behindPlan",
        "behindPlan",
        "behindPlan",
        "behindPlan",
      ])[0],
    ).toMatchObject({ tone: "bad", side: "behindPlan", periods: 4 });
  });

  it("is broken by a weigh-in outside the plan", () => {
    expect(
      streakFacts(weights, metric, [
        "onPlan",
        "onPlan",
        null,
        "onPlan",
        "onPlan",
      ]),
    ).toEqual([]);
  });
});
