import { describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { isoWeekOf } from "../calendar/iso-week.js";
import {
  bodyBatteryValues,
  deepSleepValues,
  isPlausibleNight,
  restingHeartRateValues,
  runningDistanceValues,
  sleepDurationValues,
  sleepScoreValues,
  stepsValues,
  stressValues,
} from "./garmin-series.js";

const MONDAY = unsafeCalendarDate(2026, 11, 16);
const SUNDAY = addDays(MONDAY, -1);
const SATURDAY = addDays(MONDAY, -2);
const HOUR = 3600;

describe("sleepScoreValues", () => {
  it("skips a night without a score", () => {
    expect(
      sleepScoreValues([
        testSleep(SUNDAY, { score: 61 }),
        { ...testSleep(MONDAY), score: null },
      ]),
    ).toEqual([{ date: SUNDAY, value: 61 }]);
  });
});

describe("isPlausibleNight", () => {
  it("keeps nights from three to twelve hours", () => {
    const night = (totalSeconds: number | null) =>
      isPlausibleNight(testSleep(MONDAY, { totalSeconds }));

    expect(night(3 * HOUR)).toBe(true);
    expect(night(12 * HOUR)).toBe(true);
    expect(night(3 * HOUR - 1)).toBe(false);
    expect(night(12 * HOUR + 1)).toBe(false);
    expect(night(null)).toBe(false);
  });
});

describe("sleepDurationValues", () => {
  it("skips recording faults and caps a long night at nine hours", () => {
    expect(
      sleepDurationValues([
        testSleep(SATURDAY, { totalSeconds: 2 * HOUR }),
        testSleep(SUNDAY, { totalSeconds: 7 * HOUR }),
        testSleep(MONDAY, { totalSeconds: 10 * HOUR }),
      ]),
    ).toEqual([
      { date: SUNDAY, value: 7 * HOUR, shown: 7 * HOUR },
      { date: MONDAY, value: 9 * HOUR, shown: 10 * HOUR },
    ]);
  });

  it("counts every night of nine hours or more as nine hours", () => {
    const values = sleepDurationValues([
      testSleep(SUNDAY, { totalSeconds: 9 * HOUR + 600 }),
      testSleep(MONDAY, { totalSeconds: 9 * HOUR }),
    ]);

    expect(values.map((each) => each.value)).toEqual([9 * HOUR, 9 * HOUR]);
  });
});

describe("deepSleepValues", () => {
  it("reads the deep sleep of plausible nights", () => {
    expect(
      deepSleepValues([
        testSleep(SATURDAY, { totalSeconds: 13 * HOUR, deepSeconds: 9000 }),
        { ...testSleep(SUNDAY), deepSeconds: null },
        testSleep(MONDAY, { deepSeconds: 6120 }),
      ]),
    ).toEqual([{ date: MONDAY, value: 6120 }]);
  });
});

describe("daily summary values", () => {
  const summaries = [
    testDailySummary(SUNDAY, {
      steps: 9870,
      restingHeartRate: 54,
      averageStress: 28,
      bodyBatteryHighest: 92,
    }),
    {
      ...testDailySummary(MONDAY),
      steps: null,
      restingHeartRate: null,
      averageStress: null,
      bodyBatteryHighest: null,
    },
  ];

  it("skips a day without the value", () => {
    expect(stepsValues(summaries)).toEqual([{ date: SUNDAY, value: 9870 }]);
    expect(restingHeartRateValues(summaries)).toEqual([
      { date: SUNDAY, value: 54 },
    ]);
    expect(stressValues(summaries)).toEqual([{ date: SUNDAY, value: 28 }]);
  });

  it("reads Body Battery on its highest value", () => {
    expect(bodyBatteryValues(summaries)).toEqual([{ date: SUNDAY, value: 92 }]);
  });
});

describe("runningDistanceValues", () => {
  const weeks = [-21, -14, -7, 0].map((days) =>
    isoWeekOf(addDays(MONDAY, days)),
  );

  it("starts at the first week with a run and counts later empty weeks as zero", () => {
    const activities = [
      testActivity(1, addDays(MONDAY, -12), { distanceM: 8000 }),
      testActivity(2, addDays(MONDAY, -10), { distanceM: 4000 }),
      testActivity(3, MONDAY, { distanceM: 5000 }),
      testActivity(4, MONDAY, { distanceM: 30000, typeKey: "cycling" }),
    ];

    expect(runningDistanceValues(weeks, activities)).toEqual([
      { date: addDays(MONDAY, -14), value: 12000 },
      { date: addDays(MONDAY, -7), value: 0 },
      { date: MONDAY, value: 5000 },
    ]);
  });

  it("is empty without a run", () => {
    expect(runningDistanceValues(weeks, [])).toEqual([]);
  });
});
