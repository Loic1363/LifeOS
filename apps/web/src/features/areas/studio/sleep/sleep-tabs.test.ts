import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
} from "../../../../../test/fake-garmin-api";
import { addDays } from "../../../../data";
import { wordingOf } from "../../../../style";
import { sleepAveragesOf } from "../recent-averages";
import { averageFigureOf, missedThisWeek } from "./duration-figures";
import { sleepDialOf } from "./last-night-figures";
import {
  bedtimeOnTheNight,
  clockTextOf,
  isLate,
  meanDeviation,
  recordNights,
  scoreOfNight,
} from "./night-values";
import { asleepFigureOf, scheduleFiguresOf } from "./schedule-figures";
import {
  asleepPerNightChart,
  hoursPerNightChart,
  lateNightsChart,
  weeksOfNights,
} from "./sleep-columns";
import { levelIn, sleepMatrixOf } from "./sleep-matrices";
import { miniWeeksOf, sleepTabSummaryOf } from "./sleep-tab-summaries";
import {
  addressedSleepTab,
  NO_SLEEP_GOALS,
  opensAllNights,
  sleepTabOf,
  type SleepTabData,
} from "./sleep-tabs";
import { otherStageFiguresOf, stageBoxOf } from "./stage-figures";

const TODAY = "2026-11-18";
const english = wordingOf("en");
const french = wordingOf("fr");

function night(
  back: number,
  overrides: Parameters<typeof garminNight>[0] | null = {},
  bed = "22:45",
  wake = "06:19",
): GarminDay {
  const date = addDays(TODAY, -back);
  return {
    ...emptyGarminDay(date),
    sleep:
      overrides === null
        ? null
        : garminNight({
            startLocal: `${bed < "12:00" ? date : addDays(date, -1)}T${bed}:00`,
            endLocal: `${date}T${wake}:00`,
            ...overrides,
          }),
  };
}

const nightsBack = (
  count: number,
  make: (back: number) => GarminDay = (back) => night(back),
): readonly GarminDay[] =>
  Array.from({ length: count }, (_, index) => make(count - 1 - index));

function dataOf(
  nights: readonly GarminDay[],
  goals = NO_SLEEP_GOALS,
): SleepTabData {
  return {
    today: TODAY,
    chosen: TODAY,
    nights,
    history: nights,
    averages: sleepAveragesOf(nights),
    insights: undefined,
    goals,
    dayMarks: [],
  };
}

describe("the addresses of the Sleep tabs", () => {
  it("open each tab, the former pages in the closest tab, and Last night otherwise", () => {
    expect(sleepTabOf(null)).toBe("last-night");
    expect(sleepTabOf("schedule")).toBe("schedule");
    expect(sleepTabOf("duration")).toBe("duration");
    expect(sleepTabOf("deep")).toBe("stages");
    expect(sleepTabOf("awake")).toBe("stages");
    expect(sleepTabOf("7-nights")).toBe("last-night");
    expect(sleepTabOf("30-nights")).toBe("last-night");
    expect(sleepTabOf("all-nights")).toBe("last-night");
    expect(sleepTabOf("score")).toBe("last-night");
    expect(addressedSleepTab("last-night")).toBeNull();
    expect(addressedSleepTab("stages")).toBe("stages");
  });

  it("show the 30 nights for the address of All nights", () => {
    expect(opensAllNights("all-nights")).toBe(true);
    expect(opensAllNights(null)).toBe(false);
  });
});

describe("the values of a night", () => {
  it("write a clock time from the minutes of the night", () => {
    expect(clockTextOf(-75)).toBe("22:45");
    expect(clockTextOf(77)).toBe("01:17");
    expect(clockTextOf(0)).toBe("00:00");
  });

  it("place a bedtime goal on the night, the evening before or after midnight", () => {
    expect(bedtimeOnTheNight("23:30")).toBe(-30);
    expect(bedtimeOnTheNight("00:30")).toBe(30);
  });

  it("call a night late when asleep after the bedtime goal, and never without a goal", () => {
    const late = night(0, {}, "00:10");
    expect(isLate(late, "23:30")).toBe(true);
    expect(isLate(late, "00:30")).toBe(false);
    expect(isLate(late, null)).toBe(false);
    expect(isLate(night(0, { startLocal: null }), "23:30")).toBe(false);
  });

  it("count a best only from three nights, the nights between included", () => {
    const nights = [
      night(3, { score: 70 }),
      night(2, null),
      night(1, { score: 60 }),
      night(0, { score: 75 }),
    ];
    expect(recordNights(nights, TODAY, scoreOfNight, "highest")).toBe(4);
    expect(recordNights(nights.slice(2), TODAY, scoreOfNight, "highest")).toBe(
      null,
    );
    expect(
      recordNights(nights, addDays(TODAY, -1), scoreOfNight, "lowest"),
    ).toBe(3);
  });

  it("measure regularity as the mean gap from the mean", () => {
    expect(meanDeviation([0, 60, 120])).toBe(40);
    expect(meanDeviation([])).toBeNull();
  });
});

describe("Last night", () => {
  it("puts the night on the dial with its duration, times, score against its average and best", () => {
    const nights = nightsBack(10, (back) =>
      night(back, { score: back === 0 ? 85 : 70 }),
    );
    const dial = sleepDialOf(
      nights,
      TODAY,
      { value: 72.4, periods: 10 },
      english,
    );

    expect(dial.span).toEqual({ from: -75, to: 379 });
    expect(dial.duration).toEqual({
      minutes: 432,
      hoursUnit: "h",
      text: "7 h 12 min",
    });
    expect(dial.times).toBe("22:45 → 06:19");
    expect(dial.hover).toBe("Asleep 22:45 · up 06:19");
    expect(dial.aside).toMatchObject({
      label: "Score",
      value: 85,
      note: { text: "+13 vs 10-night avg", tone: "above" },
      chips: [{ text: "Best in 10 nights", tone: "green" }],
    });
    expect(
      sleepDialOf(nights, TODAY, { value: 72.4, periods: 10 }, french).aside
        ?.note?.text,
    ).toBe("+13 face à la moy. sur 10 n.");
  });

  it("colors the gap to the average: green above, coral below, grey when equal", () => {
    const nights = nightsBack(3, (back) =>
      night(back, { score: back === 0 ? 60 : 70 }),
    );
    const below = sleepDialOf(
      nights,
      TODAY,
      { value: 70, periods: 3 },
      english,
    );
    const same = sleepDialOf(nights, TODAY, { value: 60, periods: 3 }, english);

    expect(below.aside?.note).toEqual({
      text: "−10 vs 3-night avg",
      tone: "below",
    });
    expect(same.aside?.note).toEqual({
      text: "Same as the 3-night avg",
      tone: "same",
    });
  });

  it("shows the empty ring and no score for a night not recorded, and no score when there is none", () => {
    expect(sleepDialOf([night(0, null)], TODAY, null, english)).toEqual({
      span: null,
      duration: null,
      times: null,
      hover: null,
      empty: "Not recorded",
      dialLabel: "24-hour dial: night not recorded",
      aside: null,
    });
    const unscored = sleepDialOf(
      [night(1), night(0, { score: null })],
      TODAY,
      null,
      english,
    );
    expect(unscored.aside).toMatchObject({
      value: null,
      emptyText: "No score",
    });
  });
});

describe("Duration", () => {
  it("sets the 7-night average against the target, and says when there is none", () => {
    const nights = nightsBack(10);
    const withTarget = averageFigureOf(nights, 480, english);

    expect(withTarget.title).toBe("Average, 7 nights");
    expect(withTarget.chips).toEqual([
      { text: "Target 8 h · met 0 of 10", tone: "neutral" },
      { text: "−48 min a night", tone: "coral" },
    ]);
    expect(averageFigureOf(nights, null, english).chips).toEqual([
      { text: "No target", tone: "neutral" },
    ]);
  });

  it("adds up the time missed this week under the target", () => {
    expect(missedThisWeek(nightsBack(10), TODAY, 480, english)).toEqual({
      seconds: 3 * 48 * 60,
      text: "2 h 24 min",
    });
    expect(missedThisWeek(nightsBack(10), TODAY, null, english).text).toBe(
      "No target",
    );
  });

  it("draws the hours of 14 nights, with the target line only once a target is set", () => {
    const chart = hoursPerNightChart(nightsBack(20), TODAY, 510, english);

    expect(chart.columns).toHaveLength(14);
    expect(chart.target).toBe(8.5);
    expect(chart.columns.at(-1)).toMatchObject({
      valueLabel: "7.2",
      valueText: "7 h 12 min",
      state: "highlighted",
    });
    expect(
      hoursPerNightChart(nightsBack(20), TODAY, null, english).target,
    ).toBeUndefined();
  });
});

describe("Stages", () => {
  it("puts the longest and the shortest night of a stage, with their days, in its box", () => {
    const nights = [
      night(2, { deepSeconds: 3600 }),
      night(1, { deepSeconds: 7200 }),
      night(0, { deepSeconds: 5400 }),
    ];

    expect(stageBoxOf(nights, "deep", english)).toEqual({
      lead: "Last 3 nights",
      value: "Longest 2 h, Tue 17 Nov",
      detail: "Shortest 1 h, Mon 16 Nov",
    });
  });

  it("gives REM a record, and light sleep and the time awake their 30-night average", () => {
    const nights = [
      night(3, { remSeconds: 3000, awakeSeconds: 900 }),
      night(2, { remSeconds: 3000, awakeSeconds: 900 }),
      night(1, { remSeconds: 3000, awakeSeconds: 900 }),
      night(0, { remSeconds: 6000, awakeSeconds: 300 }),
    ];
    const figures = otherStageFiguresOf(nights, nights, TODAY, english);

    expect(
      figures.map(({ label, chips }) => [
        label,
        chips?.map(({ text }) => text),
      ]),
    ).toEqual([
      ["REM", ["23%", "Best in 4 nights"]],
      ["Light", ["55%", "Avg 4 h · 4 n"]],
      ["Awake", ["1%", "Avg 13 min · 4 n"]],
    ]);
    expect(figures.every(({ chips = [] }) => chips.length <= 2)).toBe(true);
  });
});

describe("Schedule", () => {
  it("sets the bedtime of the night against its average, with the wake time", () => {
    const nights = [night(2), night(1), night(0, {}, "23:30")];

    expect(asleepFigureOf(nights, TODAY, english)).toEqual({
      slots: [{ value: "23:30", unit: "" }],
      chips: [{ text: "30 min after your average", tone: "coral" }],
      line: "Up at 06:19",
    });
  });

  it("gives the average bedtime and wake time, and the regularity against the nights before", () => {
    const before = nightsBack(4, (back) =>
      night(back + 4, {}, back % 2 === 0 ? "22:00" : "23:30"),
    );
    const recent = nightsBack(4, (back) =>
      night(back, {}, back % 2 === 0 ? "22:30" : "23:00"),
    );
    const figures = scheduleFiguresOf(recent, [...before, ...recent], english);

    expect(
      figures.map(({ label, value, chips }) => [
        label,
        value,
        chips?.map(({ text }) => text),
      ]),
    ).toEqual([
      ["Average asleep", "22:45", ["4 n"]],
      ["Average up", "06:19", ["4 n"]],
      ["Regularity", "± 15 min", ["more regular"]],
    ]);
  });

  it("colours the late nights and draws the goal line only with a bedtime goal", () => {
    const nights = nightsBack(14, (back) =>
      night(back, {}, back === 0 ? "00:30" : "22:45"),
    );
    const chart = asleepPerNightChart(nights, TODAY, "23:30", english);

    expect(chart.target).toBe(3);
    expect(chart.columns.at(-1)).toMatchObject({
      mark: "late",
      valueText: "00:30 · late",
    });
    expect(chart.columns[0]?.mark).toBe("asleep");
    const free = asleepPerNightChart(nights, TODAY, null, english);
    expect(free.target).toBeUndefined();
    expect(free.columns.every(({ mark }) => mark === "asleep")).toBe(true);
  });

  it("counts the late nights of the last six weeks, and has none without a goal", () => {
    const nights = nightsBack(14, (back) =>
      night(back, {}, back < 2 ? "00:30" : "22:45"),
    );
    const chart = lateNightsChart(nights, TODAY, "23:30", english);

    expect(chart.columns).toHaveLength(6);
    expect(chart.columns.at(-1)).toMatchObject({
      value: 2,
      valueText: "2 late nights",
      state: "in-progress",
    });
    expect(lateNightsChart(nights, TODAY, null, english).columns).toEqual([]);
  });

  it("groups the nights by ISO week, the current one last", () => {
    const weeks = weeksOfNights(nightsBack(14), TODAY, 2);
    expect(weeks.map(({ from, to }) => [from, to])).toEqual([
      ["2026-11-09", "2026-11-15"],
      ["2026-11-16", "2026-11-22"],
    ]);
    expect(weeks[1]?.nights).toHaveLength(3);
  });
});

describe("the day matrices of Sleep", () => {
  it("place a value in four levels", () => {
    expect(
      [59, 60, 80, 95].map((score) => levelIn(score, [60, 80, 90])),
    ).toEqual([1, 2, 3, 4]);
  });

  it("give each night its score, a night without a score and one not recorded, and keep a title without a date", () => {
    const nights = [
      night(2, null),
      night(1, { score: null }),
      night(0, { score: 80 }),
    ];
    const matrix = sleepMatrixOf(
      "score",
      nights,
      null,
      new Map([[TODAY, "Best in 3 nights"]]),
      english,
    );
    const last = matrix.days.slice(-2);

    expect(last).toMatchObject([
      { mark: "zero", valueText: "No score" },
      {
        mark: "sleep-three",
        valueText: "80",
        number: "80",
        detail: "Best in 3 nights",
      },
    ]);
    expect(matrix.titleFrom(matrix.days[0])).toBe("Score every night");
    expect(matrix.days.length).toBeGreaterThanOrEqual(78);
  });

  it("fold the days into the weeks of the small matrix, today marked", () => {
    const matrix = sleepMatrixOf(
      "hours",
      nightsBack(10),
      null,
      new Map(),
      english,
    );
    const weeks = miniWeeksOf(matrix.days, matrix.firstRow, TODAY);

    expect(weeks.every(({ days }) => days.length === 7)).toBe(true);
    expect(weeks.at(-1)?.days.filter(({ current }) => current)).toHaveLength(1);
    expect(weeks.at(-1)?.days.at(-1)?.mark).toBe("outside");
  });
});

describe("the tabs of Sleep", () => {
  it("give each its value, its words and the data of its small chart", () => {
    const data = dataOf(nightsBack(10), {
      nightlySleepMinutes: 480,
      bedtime: "23:30",
    });

    expect(
      (["last-night", "duration", "stages", "schedule"] as const).map((tab) => {
        const { value, unit, chart } = sleepTabSummaryOf(tab, data, english);
        return [value, unit, chart.kind];
      }),
    ).toEqual([
      ["7 h 12 min", "", "stages"],
      ["7 h 12 min", "avg 7 nights", "matrix"],
      ["1 h 30 min", "deep last night", "stacks"],
      ["22:45", "asleep", "ranges"],
    ]);
    expect(sleepTabSummaryOf("stages", data, french).unit).toBe(
      "profond, dernière nuit",
    );
  });
});
