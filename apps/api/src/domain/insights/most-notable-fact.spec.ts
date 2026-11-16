import { describe, expect, it } from "vitest";
import {
  MONDAY_16_NOVEMBER,
  SUNDAY_15_NOVEMBER,
  dailySeries,
  fullWeeks,
  repeated,
} from "../../../test/insight-series.js";
import { DEEP_SLEEP, SLEEP_DURATION, SLEEP_SCORE } from "./chart-metrics.js";
import type { Fact, RecordFact } from "./fact.js";
import { extentOf } from "./fact.js";
import { factsOf, moreNotable, mostNotableFact } from "./most-notable-fact.js";
import { settledPoint } from "./series.js";

const TODAY = MONDAY_16_NOVEMBER;
const LAST_NIGHT = settledPoint(TODAY, 79);
const NIGHT_BEFORE = settledPoint(SUNDAY_15_NOVEMBER, 58);

function record(overrides: Partial<RecordFact> = {}): RecordFact {
  return {
    rule: "record",
    point: LAST_NIGHT,
    tone: "good",
    direction: "high",
    periods: 9,
    ...overrides,
  };
}

const STREAK: Fact = {
  rule: "streak",
  point: LAST_NIGHT,
  tone: "good",
  side: "above",
  periods: 30,
};
const WEEK: Fact = {
  rule: "week",
  point: LAST_NIGHT,
  tone: "good",
  direction: "high",
  weeks: 40,
};
const AVERAGE: Fact = {
  rule: "average",
  point: LAST_NIGHT,
  tone: "neutral",
  position: "inLine",
  average: 60,
  periods: 30,
};

function ranked(facts: readonly Fact[]): readonly Fact[] {
  return [...facts].sort(moreNotable);
}

describe("extentOf", () => {
  it("is the number of periods or weeks, and nothing for the average", () => {
    expect(extentOf(record({ periods: 15 }))).toBe(15);
    expect(extentOf(STREAK)).toBe(30);
    expect(extentOf(WEEK)).toBe(40);
    expect(extentOf(AVERAGE)).toBe(0);
  });
});

describe("moreNotable", () => {
  it("ranks a record, then a streak, then a week, then the average", () => {
    expect(ranked([AVERAGE, WEEK, STREAK, record({ periods: 7 })])).toEqual([
      record({ periods: 7 }),
      STREAK,
      WEEK,
      AVERAGE,
    ]);
  });

  it("prefers the larger number between a good and a bad fact", () => {
    const good = record({ tone: "good", direction: "high", periods: 7 });
    const bad = record({
      tone: "bad",
      direction: "low",
      periods: 9,
      point: NIGHT_BEFORE,
    });

    expect(ranked([good, bad])).toEqual([bad, good]);
  });

  it("prefers the more recent period at equal numbers", () => {
    const earlier = record({ tone: "bad", point: NIGHT_BEFORE });
    const later = record({ tone: "bad" });

    expect(ranked([earlier, later])).toEqual([later, earlier]);
  });

  it("prefers the good fact when everything else is equal", () => {
    const good = record({ tone: "good" });
    const bad = record({ tone: "bad", direction: "low" });

    expect(ranked([bad, good])).toEqual([good, bad]);
  });
});

describe("factsOf", () => {
  it("has no fact with six values and some with seven", () => {
    const six = dailySeries([50, 51, 52, 53, 54, 79]);
    const seven = dailySeries([50, 51, 52, 53, 54, 55, 79]);

    expect(factsOf({ metric: SLEEP_SCORE, series: six }, TODAY)).toEqual([]);
    expect(
      factsOf({ metric: SLEEP_SCORE, series: seven }, TODAY).map(
        (fact) => fact.rule,
      ),
    ).toContain("record");
  });

  it("does not compare a secondary metric with its average", () => {
    const series = dailySeries([58, 62, 58, 62, 58, 62, 58, 62]);

    expect(factsOf({ metric: DEEP_SLEEP, series }, TODAY)).toEqual([]);
    expect(
      factsOf({ metric: SLEEP_DURATION, series }, TODAY).map(
        (fact) => fact.rule,
      ),
    ).toEqual(["average"]);
  });
});

describe("mostNotableFact", () => {
  it("is nothing without a fact", () => {
    expect(mostNotableFact([], TODAY)).toBeNull();
    expect(
      mostNotableFact(
        [{ metric: SLEEP_SCORE, series: dailySeries([70, 71]) }],
        TODAY,
      ),
    ).toBeNull();
  });

  it("is the record when a record and a streak both hold", () => {
    const series = dailySeries([...repeated(60, 7), 70, 71, 72]);

    expect(
      mostNotableFact([{ metric: SLEEP_SCORE, series }], TODAY)?.fact,
    ).toMatchObject({ rule: "record", periods: 10, tone: "good" });
  });

  it("is the streak when no record holds", () => {
    const series = dailySeries([...repeated(55, 25), 66, 65, 66, 65, 64]);

    expect(
      mostNotableFact([{ metric: SLEEP_SCORE, series }], TODAY)?.fact,
    ).toMatchObject({ rule: "streak", periods: 5 });
  });

  it("is the week when neither a record nor a streak holds", () => {
    const series = dailySeries(
      [...fullWeeks([80, 60, 61, 62, 63, 64]), 78, 78, 78, 78, 78, 50, 50],
      SUNDAY_15_NOVEMBER,
    );

    expect(
      mostNotableFact([{ metric: SLEEP_SCORE, series }], TODAY)?.fact,
    ).toMatchObject({ rule: "week", weeks: 6, tone: "good" });
  });

  it("is the average otherwise", () => {
    const series = dailySeries(
      Array.from({ length: 30 }, (_, index) => (index % 2 === 0 ? 58 : 62)),
    );

    expect(
      mostNotableFact([{ metric: SLEEP_SCORE, series }], TODAY)?.fact,
    ).toMatchObject({ rule: "average", position: "inLine", average: 60 });
  });

  it("picks among several metrics of one chart, with its metric", () => {
    const duration = dailySeries([...repeated(25200, 9), 20000]);
    const deep = dailySeries([4000, ...repeated(5400, 8), 7000]);
    const notable = mostNotableFact(
      [
        { metric: SLEEP_DURATION, series: duration },
        { metric: DEEP_SLEEP, series: deep },
      ],
      TODAY,
    );

    expect(notable?.metric).toBe(DEEP_SLEEP);
    expect(notable?.fact).toMatchObject({
      rule: "record",
      tone: "good",
      periods: 10,
    });
  });

  it("keeps the first metric when two facts are equally notable", () => {
    const duration = dailySeries([...repeated(25200, 9), 30000]);
    const deep = dailySeries([...repeated(5400, 9), 7000]);

    expect(
      mostNotableFact(
        [
          { metric: SLEEP_DURATION, series: duration },
          { metric: DEEP_SLEEP, series: deep },
        ],
        TODAY,
      )?.metric,
    ).toBe(SLEEP_DURATION);
  });
});
