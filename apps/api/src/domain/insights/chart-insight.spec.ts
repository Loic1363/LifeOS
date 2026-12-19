import { describe, expect, it } from "vitest";
import { testSleep } from "../../../test/garmin-records.js";
import {
  MONDAY_16_NOVEMBER,
  SUNDAY_15_NOVEMBER,
  dailySeries,
  fullWeeks,
  repeated,
  weeklySeries,
  withLastInProgress,
} from "../../../test/insight-series.js";
import { addDays } from "../calendar/calendar-date.js";
import { chartInsight } from "./chart-insight.js";
import {
  ALCOHOLIC_DRINKS,
  DEEP_SLEEP,
  SLEEP_DURATION,
  SLEEP_SCORE,
  STEPS,
} from "./chart-metrics.js";
import { deepSleepValues, sleepDurationValues } from "./garmin-series.js";
import { seriesOf } from "./metric-series.js";
import { weightCandidates } from "./weight-series.js";

const TODAY = MONDAY_16_NOVEMBER;
const HOUR = 3600;

function scoreInsight(values: readonly (number | null)[], endingOn = TODAY) {
  return chartInsight(
    [{ metric: SLEEP_SCORE, series: dailySeries(values, endingOn) }],
    TODAY,
    "en",
  );
}

describe("chartInsight on a sleep score", () => {
  it("states a record first", () => {
    expect(scoreInsight([85, ...repeated(60, 14), 79])).toMatchObject({
      text: "79 last night, your best in 15 nights",
      tone: "good",
      rule: "record",
      period: { kind: "day", date: TODAY },
    });
  });

  it("states a low as neutrally as a high", () => {
    expect(scoreInsight([50, ...repeated(70, 19), 58])).toMatchObject({
      text: "58 last night, your lowest in 20 nights",
      tone: "bad",
      rule: "record",
    });
  });

  it("states a streak without a record", () => {
    expect(
      scoreInsight([...repeated(55, 25), 66, 65, 66, 65, 64]),
    ).toMatchObject({
      text: "5 nights above your average in a row",
      tone: "good",
      rule: "streak",
    });
  });

  it("states a record week without a record or a streak", () => {
    expect(
      scoreInsight(
        [...fullWeeks([80, 60, 61, 62, 63, 64]), 78, 78, 78, 78, 78, 50, 50],
        SUNDAY_15_NOVEMBER,
      ),
    ).toMatchObject({
      text: "Your best week in 6 weeks",
      tone: "good",
      rule: "week",
      period: { kind: "day", date: SUNDAY_15_NOVEMBER },
    });
  });

  it("compares with the average otherwise", () => {
    expect(
      scoreInsight(
        Array.from({ length: 30 }, (_, index) => (index % 2 === 0 ? 58 : 62)),
      ),
    ).toMatchObject({
      text: "In line with your 30-night average (60)",
      tone: "neutral",
      rule: "average",
    });
  });

  it("skips nights without a score instead of counting them as zero", () => {
    expect(
      scoreInsight([
        85,
        ...repeated(60, 7),
        null,
        null,
        ...repeated(60, 7),
        79,
      ]),
    ).toMatchObject({ text: "79 last night, your best in 15 nights" });
  });

  it("says nothing with fewer than seven values", () => {
    expect(scoreInsight([60, 61, null, 62, 63, 64, 79])).toBeNull();
    expect(scoreInsight([60, 61, 59, 62, 63, 64, 79])).not.toBeNull();
  });
});

describe("chartInsight on a period in progress", () => {
  it("is about yesterday while today's steps cannot say anything", () => {
    const series = withLastInProgress(
      dailySeries([...repeated(9000, 8), 4000, 300]),
    );

    expect(
      chartInsight([{ metric: STEPS, series }], TODAY, "en"),
    ).toMatchObject({
      text: "4,000 steps yesterday, your lowest in 9 days",
      tone: "bad",
      period: { kind: "day", date: addDays(TODAY, -1) },
    });
  });

  it("is about this week once it already holds the most drinks", () => {
    const series = withLastInProgress(weeklySeries([12, 4, 5, 3, 6, 4, 5, 9]));

    expect(
      chartInsight([{ metric: ALCOHOLIC_DRINKS, series }], TODAY, "en"),
    ).toMatchObject({
      text: "9 drinks this week, your most in 7 weeks",
      tone: "bad",
      period: { kind: "week", date: TODAY },
    });
  });

  it("never calls a running week the fewest", () => {
    const series = withLastInProgress(
      weeklySeries([4, 5, 6, 4, 5, 6, 4, 5, 0]),
    );

    expect(
      chartInsight([{ metric: ALCOHOLIC_DRINKS, series }], TODAY, "en")?.text,
    ).toBe("In line with your 8-week average (4.9 drinks)");
  });
});

describe("chartInsight on the sleep stages", () => {
  function nights(
    totals: readonly number[],
    deeps: readonly number[],
  ): ReturnType<typeof testSleep>[] {
    return totals.map((totalSeconds, index) =>
      testSleep(addDays(TODAY, index - totals.length + 1), {
        totalSeconds,
        deepSeconds: deeps[index] ?? null,
      }),
    );
  }

  function stagesInsight(sleeps: ReturnType<typeof testSleep>[]) {
    return chartInsight(
      [
        {
          metric: SLEEP_DURATION,
          series: seriesOf(SLEEP_DURATION, sleepDurationValues(sleeps), TODAY),
        },
        {
          metric: DEEP_SLEEP,
          series: seriesOf(DEEP_SLEEP, deepSleepValues(sleeps), TODAY),
        },
      ],
      TODAY,
      "en",
    );
  }

  it("stops a record at an earlier night of nine hours or more", () => {
    const sleeps = nights(
      [9.5 * HOUR, ...repeated(7 * HOUR, 8), 9 * HOUR + 600],
      repeated(5400, 10),
    );

    expect(stagesInsight(sleeps)?.text).toBe(
      "9 h 10 min last night, your best in 9 nights",
    );
  });

  it("is about deep sleep when that is the more notable fact", () => {
    const sleeps = nights(
      [8 * HOUR, ...repeated(7 * HOUR, 8), 7.5 * HOUR],
      [...repeated(5400, 9), 6120],
    );

    expect(stagesInsight(sleeps)).toMatchObject({
      text: "Deep sleep 1 h 42 min last night, your best in 10 nights",
      tone: "good",
    });
  });

  it("compares the total duration with its average otherwise", () => {
    const sleeps = nights(repeated(7 * HOUR + 720, 10), repeated(5400, 10));

    expect(stagesInsight(sleeps)?.text).toBe(
      "In line with your 10-night average (7 h 12 min)",
    );
  });
});

describe("chartInsight on the weight", () => {
  const start = addDays(TODAY, -9);
  const plan = {
    startDate: start,
    startWeightKg: 101,
    targetDate: addDays(start, 365),
    targetWeightKg: 80,
  };

  function weightInsight(
    kilograms: readonly number[],
    withPlan: boolean,
    targetWeightKg: number | null = 80,
  ) {
    const weights = kilograms.map((weightKg, index) => ({
      date: addDays(TODAY, index - kilograms.length + 1),
      weightKg,
    }));
    return chartInsight(
      weightCandidates(
        { weights, plan: withPlan ? plan : null, targetWeightKg },
        TODAY,
      ),
      TODAY,
      "en",
    );
  }

  it("reads a low as good toward a lower target", () => {
    expect(
      weightInsight(
        [100.2, 101, 101.2, 101.1, 101.3, 101, 101.2, 100.8],
        false,
      ),
    ).toMatchObject({
      text: "100.8 kg today, your lowest in 7 weigh-ins",
      tone: "good",
    });
  });

  it("reads the same low as bad toward a higher target", () => {
    expect(
      weightInsight(
        [100.2, 101, 101.2, 101.1, 101.3, 101, 101.2, 100.8],
        false,
        110,
      ),
    ).toMatchObject({
      text: "100.8 kg today, your lowest in 7 weigh-ins",
      tone: "bad",
    });
  });

  it("colours nothing without a target", () => {
    expect(
      weightInsight(
        [100.2, 101, 101.2, 101.1, 101.3, 101, 101.2, 100.8],
        false,
        null,
      )?.tone,
    ).toBe("neutral");
  });

  it("counts the weigh-ins on plan in a row when a plan exists", () => {
    expect(
      weightInsight([100.3, 103, 103, 103, 103, 100.5, 100.4, 100.6], true),
    ).toMatchObject({
      text: "3 weigh-ins on plan in a row",
      tone: "good",
      rule: "streak",
    });
  });

  it("counts the weigh-ins behind plan in a row", () => {
    expect(
      weightInsight([100.5, 100.4, 100.6, 100.5, 103, 103.2, 103.1, 103], true),
    ).toMatchObject({
      text: "4 weigh-ins behind plan in a row",
      tone: "bad",
      rule: "streak",
    });
  });
});
