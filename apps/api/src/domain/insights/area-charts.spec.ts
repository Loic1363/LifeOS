import { describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import {
  CURL,
  PLANK,
  PUSH_UP,
  repsSet,
  testWorkout,
} from "../../../test/gym-records.js";
import { drinkingDay, soberDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  activityCharts,
  bodyCharts,
  drinksCharts,
  gymCharts,
  heartCharts,
  sleepCharts,
} from "./area-charts.js";

const TODAY = unsafeCalendarDate(2026, 11, 16);

function lastDays<Item>(
  count: number,
  itemOf: (date: CalendarDate, index: number) => Item,
): Item[] {
  return Array.from({ length: count }, (_, index) =>
    itemOf(addDays(TODAY, index - count + 1), index),
  );
}

describe("bodyCharts", () => {
  it("is the weight chart", () => {
    const weights = lastDays(8, (date, index) => ({
      date,
      weightKg: index === 7 ? 100.8 : 101 + (index % 2) / 10,
    }));

    expect(
      bodyCharts({ weights, plan: null, targetWeightKg: 80 }, TODAY, "en"),
    ).toMatchObject([
      {
        chart: "weight",
        exerciseId: null,
        insight: { text: "100.8 kg today, your lowest in 8 weigh-ins" },
      },
    ]);
  });
});

describe("sleepCharts", () => {
  it("is the score chart, then the stages chart", () => {
    const sleeps = lastDays(10, (date, index) =>
      testSleep(date, { score: index === 9 ? 79 : 60 }),
    );

    expect(sleepCharts(sleeps, TODAY, "en")).toMatchObject([
      {
        chart: "sleepScore",
        exerciseId: null,
        insight: { text: "79 last night, your best in 10 nights" },
      },
      {
        chart: "sleepStages",
        exerciseId: null,
        insight: { text: "In line with your 10-night average (7 h)" },
      },
    ]);
  });

  it("has no sentence without enough nights", () => {
    expect(sleepCharts([], TODAY, "en").map((chart) => chart.insight)).toEqual([
      null,
      null,
    ]);
  });
});

describe("activityCharts", () => {
  it("is the running chart over weeks, then the steps chart over days", () => {
    const activities = lastDays(8, (_, index) =>
      testActivity(index + 1, addDays(TODAY, (index - 8) * 7), {
        distanceM: index === 7 ? 24460 : 10000,
      }),
    );
    const summaries = lastDays(9, (date, index) =>
      testDailySummary(date, { steps: index === 7 ? 4000 : 9000 }),
    );
    const charts = activityCharts(activities, summaries, TODAY, "en");

    expect(charts.map((chart) => chart.chart)).toEqual([
      "runningDistance",
      "steps",
    ]);
    expect(charts[0]?.insight).toMatchObject({
      text: "24.5 km last week, your best in 8 weeks",
      period: { kind: "week" },
    });
    expect(charts[1]?.insight?.text).toBe(
      "4,000 steps yesterday, your lowest in 8 days",
    );
  });
});

describe("heartCharts", () => {
  it("is the resting heart rate, the stress and the Body Battery charts", () => {
    const summaries = lastDays(9, (date, index) =>
      testDailySummary(date, {
        restingHeartRate: index === 8 ? 52 : 58,
        averageStress: index === 7 ? 44 : 30,
        bodyBatteryHighest: index === 8 ? 96 : 85,
      }),
    );
    const charts = heartCharts(summaries, TODAY, "en");

    expect(charts.map((chart) => chart.chart)).toEqual([
      "restingHeartRate",
      "stress",
      "bodyBattery",
    ]);
    expect(charts.map((chart) => chart.insight?.text)).toEqual([
      "52 bpm today, your lowest in 9 days",
      "44 yesterday, your highest in 8 days",
      "96 today, your best in 9 days",
    ]);
    expect(charts.map((chart) => chart.insight?.tone)).toEqual([
      "good",
      "bad",
      "good",
    ]);
  });
});

describe("drinksCharts", () => {
  it("is three weekly charts, then water and coffee", () => {
    const days = lastDays(70, (date, index) =>
      index % 7 === 5
        ? drinkingDay(date, index === 68 ? 9 : 2)
        : soberDay(date),
    );
    const charts = drinksCharts(days, TODAY, "en");

    expect(charts.map((chart) => chart.chart)).toEqual([
      "alcoholicDrinks",
      "alcoholFreeDays",
      "alcoholEnergy",
      "water",
      "coffee",
    ]);
    expect(charts[0]?.insight).toMatchObject({
      text: "9 drinks last week, your most in 10 weeks",
      tone: "bad",
      period: { kind: "week", date: addDays(TODAY, -7) },
    });
    expect(charts[3]?.insight?.text).toBe(
      "In line with your 30-day average (0 cl)",
    );
  });

  it("reads water and coffee over the last 365 days only", () => {
    const longAgo = addDays(TODAY, -366);
    const days = [soberDay(longAgo), ...lastDays(6, (date) => soberDay(date))];

    expect(drinksCharts(days, TODAY, "en")[3]?.insight).toBeNull();
    expect(
      drinksCharts([soberDay(addDays(TODAY, -364)), ...days], TODAY, "en")[3]
        ?.insight,
    ).not.toBeNull();
  });
});

describe("gymCharts", () => {
  it("is one volume chart per exercise that has a set", () => {
    const workouts = lastDays(8, (_, index) =>
      testWorkout(addDays(TODAY, (index - 8) * 7), [
        repsSet(PUSH_UP, index === 7 ? 30 : 8),
        repsSet(CURL, 10, 10),
      ]),
    );
    const charts = gymCharts([PUSH_UP, CURL, PLANK], workouts, TODAY, "en");

    expect(
      charts.map(({ chart, exerciseId }) => ({ chart, exerciseId })),
    ).toEqual([
      { chart: "gymVolume", exerciseId: PUSH_UP.id },
      { chart: "gymVolume", exerciseId: CURL.id },
    ]);
    expect(charts[0]?.insight?.text).toBe(
      "30 reps last week, your best in 8 weeks",
    );
    expect(charts[1]?.insight?.text).toBe(
      "In line with your 8-week average (200 kg)",
    );
  });
});
