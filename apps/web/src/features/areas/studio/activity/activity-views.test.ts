import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { emptyGarminDay } from "../../../../../test/fake-garmin-api";
import {
  GARMIN_TODAY,
  emptyGarminDays,
  filledGarminDays,
  runningWeeksOf,
  runsOf,
} from "../../../../../test/garmin-tab-fixtures";
import { addDays } from "../../../../data";
import { englishWording, wordingOf } from "../../../../style";
import { activityTabSummaryOf } from "./activity-tab-summaries";
import {
  ACTIVITY_TABS,
  activityTabOf,
  addressedActivityTab,
  type ActivityTabData,
} from "./activity-tabs";
import {
  averagePaceOf,
  latestRunsOf,
  runningCounterOf,
  runningFiguresOf,
  runningScoreOf,
  runningWeekBarsOf,
  weeksAtGoalOf,
} from "./running-view";
import {
  STEP_REFERENCE,
  stepsCounterOf,
  stepsFiguresOf,
  stepsLineOf,
  stepsMatrixOf,
  weekdayStepsOf,
} from "./steps-view";

const DAYS = filledGarminDays();

function dataOf(
  days: readonly GarminDay[] = DAYS,
  overrides: Partial<ActivityTabData> = {},
): ActivityTabData {
  return {
    today: GARMIN_TODAY,
    days,
    weeks: runningWeeksOf(days),
    runs: runsOf(days),
    goalKm: 20,
    criterion: { points: 52, maximum: 65 },
    ...overrides,
  };
}

const EMPTY = dataOf(emptyGarminDays(), { criterion: null });

const withDay = (
  days: readonly GarminDay[],
  date: string,
  change: Partial<GarminDay>,
): readonly GarminDay[] =>
  days.map((day) => (day.date === date ? { ...day, ...change } : day));

describe("the Activity tabs", () => {
  it("opens Steps first and gives Running its own address", () => {
    expect(ACTIVITY_TABS).toEqual(["steps", "running"]);
    expect(activityTabOf(null)).toBe("steps");
    expect(activityTabOf("running")).toBe("running");
    expect(activityTabOf("other")).toBe("steps");
    expect(addressedActivityTab("steps")).toBeNull();
    expect(addressedActivityTab("running")).toBe("running");
  });

  it("gives each tab a value, a short unit and the bars of its small chart", () => {
    const data = dataOf(withDay(DAYS, GARMIN_TODAY, { steps: 8412 }));
    const steps = activityTabSummaryOf("steps", data, englishWording);
    const running = activityTabSummaryOf("running", data, englishWording);

    expect(steps.value).toBe("8,412");
    expect(steps.unit).toBe("steps today");
    expect(steps.bars).toHaveLength(30);
    expect(steps.bars.at(-1)).toMatchObject({ value: 8412, strong: false });
    expect(running.unit).toBe("of 20 km this week");
    expect(running.bars).toHaveLength(52);
  });

  it("shows a dash and no strong bar without data", () => {
    const steps = activityTabSummaryOf("steps", EMPTY, englishWording);
    const running = activityTabSummaryOf("running", EMPTY, englishWording);

    expect(steps.value).toBe("–");
    expect(
      steps.bars.every(({ value, strong }) => value === 0 && !strong),
    ).toBe(true);
    expect(running.value).toBe("0");
  });
});

describe("the Steps tab", () => {
  it("compares today with the average of the 30 days before it, today being left out", () => {
    const days = DAYS.map((day) =>
      day.date < GARMIN_TODAY
        ? { ...day, steps: 8000 }
        : { ...day, steps: 9000 },
    );
    const counter = stepsCounterOf(dataOf(days), englishWording);

    expect(counter.value).toBe("9,000");
    expect(counter.segmentsValue).toBe(9000);
    expect(counter.toned).toEqual({
      lead: "+1,000",
      tone: "better",
      rest: "vs 30-day average",
    });
    expect(counter.line).toBeNull();
  });

  it("writes fewer steps than the average with a minus sign, as a worse value", () => {
    const days = DAYS.map((day) =>
      day.date < GARMIN_TODAY
        ? { ...day, steps: 8000 }
        : { ...day, steps: 7500 },
    );
    expect(stepsCounterOf(dataOf(days), englishWording).toned).toMatchObject({
      lead: "\u2212500",
      tone: "worse",
    });
  });

  it("stops the segments at the reference of 10 000 steps", () => {
    const counter = stepsCounterOf(
      dataOf(withDay(DAYS, GARMIN_TODAY, { steps: 14_000 })),
      englishWording,
    );
    expect(counter.segmentsValue).toBe(STEP_REFERENCE);
  });

  it("says so when there is no step today or no average yet", () => {
    expect(stepsCounterOf(EMPTY, englishWording)).toMatchObject({
      value: "–",
      toned: null,
      line: "No steps recorded today",
    });
    const onlyToday = dataOf(
      withDay(emptyGarminDays(), GARMIN_TODAY, { steps: 5000 }),
    );
    expect(stepsCounterOf(onlyToday, englishWording)).toMatchObject({
      toned: null,
      line: "No 30-day average yet",
    });
  });

  it("levels the matrix at 7 000, 9 000 and 11 000 steps, a missing day empty", () => {
    const days = withDay(
      withDay(
        withDay(withDay(DAYS, "2026-12-22", { steps: 6999 }), "2026-12-23", {
          steps: 7000,
        }),
        "2026-12-24",
        { steps: 9500 },
      ),
      "2026-12-25",
      { steps: null },
    );
    const matrix = stepsMatrixOf(
      dataOf(withDay(days, GARMIN_TODAY, { steps: 11_000 })),
      englishWording,
    );
    const marks = matrix.days.slice(-5).map(({ mark }) => mark);

    expect(marks).toEqual([
      "area-one",
      "area-two",
      "area-three",
      "zero",
      "area-four",
    ]);
    expect(matrix.days.at(-1)?.key).toBe(GARMIN_TODAY);
    expect(matrix.days.at(-2)?.valueText).toBe("No steps recorded");
    expect(matrix.legend.entries.map(({ label }) => label)).toEqual([
      "Under 7,000",
      "7,000 to 8,999",
      "9,000 to 10,999",
      "11,000 or more",
      "No steps recorded",
    ]);
  });

  it("marks the days before the first recorded one as not recorded", () => {
    const days = emptyGarminDays().map((day) =>
      day.date >= addDays(GARMIN_TODAY, -3) ? { ...day, steps: 5000 } : day,
    );
    const matrix = stepsMatrixOf(dataOf(days), englishWording);

    expect(matrix.days.length).toBeGreaterThanOrEqual(12 * 7 - 6);
    expect(matrix.days[0]?.mark).toBe("missing");
    expect(matrix.days.at(-1)?.mark).not.toBe("missing");
  });

  it("gives the average, the best day and the days at the reference over 30 days", () => {
    const days = DAYS.map((day, index) => ({
      ...day,
      steps: index === DAYS.length - 5 ? 15_000 : 10_000,
    }));
    const [average, best, atReference] = stepsFiguresOf(
      dataOf(days),
      englishWording,
    );

    expect(average).toMatchObject({ value: "10,167", unit: "steps" });
    expect(best).toMatchObject({ value: "15,000", note: "Tue 22 Dec" });
    expect(atReference).toMatchObject({
      label: "Days at 10,000 or more",
      value: "30",
      unit: "of 30",
    });
  });

  it("draws 30 days with their 7-day average, a missing day as a gap", () => {
    const line = stepsLineOf(
      dataOf(withDay(DAYS, "2026-12-20", { steps: null })),
      englishWording,
    );

    expect(line.points).toHaveLength(30);
    expect(line.points.at(-1)?.key).toBe(GARMIN_TODAY);
    expect(
      line.points.find(({ key }) => key === "2026-12-20")?.value,
    ).toBeNull();
    expect(line.points.every(({ average }) => average !== null)).toBe(true);
    expect(line.points.at(-1)?.label).toBe("26");
    expect(line.scale.low).toBe(0);
    expect(line.empty).toBe(false);
    expect(stepsLineOf(EMPTY, englishWording).empty).toBe(true);
  });

  it("averages each weekday over the 12 weeks before today, the two highest the brightest, in thousands", () => {
    const days = DAYS.map((day) => {
      const weekday = new Date(`${day.date}T12:00:00`).getDay();
      return {
        ...day,
        steps: weekday === 6 ? 12_000 : weekday === 0 ? 11_500 : 8_000,
      };
    });
    const weekdays = weekdayStepsOf(dataOf(days), englishWording);

    expect(weekdays.bars.map(({ valueLabel }) => valueLabel)).toEqual([
      "8k",
      "8k",
      "8k",
      "8k",
      "8k",
      "12k",
      "11.5k",
    ]);
    expect(weekdays.bars.map(({ mark }) => mark)).toEqual([
      "area-two",
      "area-two",
      "area-two",
      "area-two",
      "area-two",
      "area-four",
      "area-four",
    ]);
    expect(weekdayStepsOf(EMPTY, englishWording).empty).toBe(true);
  });
});

describe("the Running tab", () => {
  it("counts this week's kilometres of the goal, in five segments, with what is left", () => {
    const data = dataOf();
    const counter = runningCounterOf(data, englishWording);
    const current = data.weeks.at(-1);

    expect(counter.goal).toBe(20);
    expect(counter.unit).toBe("of 20 km");
    expect(counter.value).toBe(
      englishWording.formats.kilometresParts((current?.distanceM ?? 0) / 1000)
        .value,
    );
    expect(counter.lines).toHaveLength(2);
    expect(counter.lines[1]).toMatch(/of the last 11 weeks at goal$/);
  });

  it("hides every goal element without a running goal", () => {
    const data = dataOf(DAYS, { goalKm: null });

    expect(runningCounterOf(data, englishWording)).toMatchObject({
      goal: null,
      unit: "km",
      lines: [],
    });
    expect(activityTabSummaryOf("running", data, englishWording)).toMatchObject(
      {
        unit: "km this week",
      },
    );
    expect(
      activityTabSummaryOf("running", data, englishWording).bars.some(
        ({ strong }) => strong,
      ),
    ).toBe(false);
    expect(
      runningWeekBarsOf(data, englishWording).bars.every(
        ({ mark }) => mark === "area-two",
      ),
    ).toBe(true);
  });

  it("counts a week without runs as below the goal and draws it at zero", () => {
    const quiet = DAYS.map((day) =>
      day.date >= "2026-12-14" && day.date <= "2026-12-20"
        ? { ...day, running: { distanceM: 0, runs: 0 } }
        : { ...day, running: { distanceM: 25_000, runs: 1 } },
    );
    const data = dataOf(quiet);
    const bars = runningWeekBarsOf(data, englishWording).bars;
    const empty = bars.find(({ key }) => key === "2026-W51");

    expect(empty).toMatchObject({ value: 0, mark: "area-two" });
    expect(weeksAtGoalOf(data)).toEqual({ count: 10, of: 11 });
    expect(bars.at(-1)).toMatchObject({ progress: true, strong: true });
  });

  it("says when the goal is reached", () => {
    const data = dataOf(DAYS, { goalKm: 1 });
    expect(runningCounterOf(data, englishWording).lines[0]).toBe(
      "Goal reached",
    );
  });

  it("averages the pace of the latest runs by their distance", () => {
    const [first, second] = runsOf(DAYS);
    if (first === undefined || second === undefined) {
      throw new Error("Two runs are expected");
    }
    expect(
      averagePaceOf([
        { ...first, distanceM: 10_000, paceSecondsPerKm: 300 },
        { ...second, distanceM: 5_000, paceSecondsPerKm: 360 },
      ]),
    ).toEqual({ seconds: 320, runs: 2 });
    expect(averagePaceOf([])).toBeNull();
  });

  it("gives the runs of the month, the pace of the last 10 and the longest run of 12 months", () => {
    const [month, pace, longest] = runningFiguresOf(dataOf(), englishWording);

    expect(month?.label).toBe("Runs in December");
    expect(pace).toMatchObject({ label: "Pace, last 10 runs", unit: "/km" });
    expect(longest).toMatchObject({
      label: "Longest run, 12 months",
      unit: "km",
    });
    const none = runningFiguresOf(EMPTY, englishWording);
    expect(none.map(({ value }) => value)).toEqual(["0", "–", "–"]);
  });

  it("lists the 6 latest runs, newest first and brightest", () => {
    const runs = latestRunsOf(dataOf(), englishWording);

    expect(runs).toHaveLength(6);
    expect(runs[0]?.strong).toBe(true);
    expect(runs.slice(1).some(({ strong }) => strong)).toBe(false);
    expect(Math.max(...runs.map(({ share }) => share))).toBe(1);
    expect(latestRunsOf(EMPTY, englishWording)).toEqual([]);
  });

  it("writes the running criterion and the running heart rate", () => {
    const score = runningScoreOf(dataOf(), englishWording);

    expect(score.criterion).toMatchObject({ value: "52", unit: "of 65" });
    expect(score.share).toBeCloseTo(0.8);
    expect(score.heartRate).toMatchObject({
      unit: "bpm",
      note: "last 10 runs",
    });
    expect(runningScoreOf(EMPTY, englishWording)).toMatchObject({
      share: null,
      criterion: { value: "–" },
      heartRate: { value: "–" },
    });
  });

  it("speaks French", () => {
    const french = wordingOf("fr");
    expect(activityTabSummaryOf("running", dataOf(), french).unit).toBe(
      "sur 20\u00a0km cette semaine",
    );
    expect(runningFiguresOf(dataOf(), french)[2]?.label).toBe(
      "Plus longue course, 12 mois",
    );
  });

  it("works with missing days and an empty run list", () => {
    const sparse = DAYS.map((day, index) =>
      index % 2 === 0 ? emptyGarminDay(day.date) : day,
    );
    const data = dataOf(sparse, { runs: [] });

    expect(latestRunsOf(data, englishWording)).toEqual([]);
    expect(runningWeekBarsOf(data, englishWording).bars).toHaveLength(52);
  });
});
