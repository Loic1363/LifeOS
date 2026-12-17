import { describe, expect, it } from "vitest";
import {
  addDays,
  compareCalendarDates,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekOf, formatIsoWeek } from "../../domain/calendar/iso-week.js";
import {
  BODY_BATTERY_MAX,
  HEART_RATE_MAX,
  SLEEP_SCORE_MAX,
  SLEEP_SCORE_MIN,
} from "../../domain/garmin/garmin-bounds.js";
import { dateOfLocalDateTime } from "../../domain/garmin/local-date-time.js";
import { activityDate } from "../../domain/garmin/running-distance.js";
import { isRun } from "../../domain/garmin/runs.js";
import { LONG_RUN_TARGET_M } from "./demo-garmin.js";
import { FAST_PHASE_DAYS } from "./demo-timeline.js";
import { generateDemoData } from "./generate-demo-data.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const demo = generateDemoData(TODAY);
const { dailySummaries, sleeps, activities } = demo.garmin;
const FAST_PHASE_START = addDays(TODAY, -FAST_PHASE_DAYS);

function weeklyRuns(from: ReturnType<typeof addDays>) {
  const weeks = new Map<string, { runs: number; longestM: number }>();
  for (const run of activities) {
    const date = activityDate(run);
    if (compareCalendarDates(date, from) < 0) {
      continue;
    }
    const key = formatIsoWeek(isoWeekOf(date));
    const week = weeks.get(key) ?? { runs: 0, longestM: 0 };
    weeks.set(key, {
      runs: week.runs + 1,
      longestM: Math.max(week.longestM, run.distanceM ?? 0),
    });
  }
  return weeks;
}

describe("the demo Garmin data", () => {
  it("is deterministic and leaves the manual demo data unchanged", () => {
    expect(generateDemoData(TODAY)).toEqual(demo);
  });

  it("has one daily summary and one night for every day of the demo, never after today", () => {
    expect(dailySummaries).toHaveLength(390);
    expect(sleeps).toHaveLength(dailySummaries.length);
    expect(dailySummaries.map((day) => formatCalendarDate(day.date))).toEqual(
      sleeps.map((night) => formatCalendarDate(night.date)),
    );
    expect(formatCalendarDate(dailySummaries[0]?.date ?? TODAY)).toBe(
      "2025-10-20",
    );
    expect(formatCalendarDate(dailySummaries.at(-1)?.date ?? TODAY)).toBe(
      "2026-11-13",
    );
    for (const run of activities) {
      expect(
        compareCalendarDates(activityDate(run), TODAY),
      ).toBeLessThanOrEqual(0);
    }
  });

  it("stays within the ranges the database accepts", () => {
    for (const night of sleeps) {
      expect(night.score).toBeGreaterThanOrEqual(SLEEP_SCORE_MIN);
      expect(night.score).toBeLessThanOrEqual(SLEEP_SCORE_MAX);
      expect(night.totalSeconds).toBe(
        (night.deepSeconds ?? 0) +
          (night.lightSeconds ?? 0) +
          (night.remSeconds ?? 0),
      );
      expect(night.lightSeconds).toBeGreaterThan(0);
      expect(night.remSeconds).toBeGreaterThan(0);
      expect(night.awakeSeconds).toBeGreaterThan(0);
      expect(night.endLocal).not.toBeNull();
      if (night.endLocal !== null) {
        expect(dateOfLocalDateTime(night.endLocal)).toEqual(night.date);
      }
      expect(night.endUtc?.getTime() ?? 0).toBeGreaterThan(
        night.startUtc?.getTime() ?? Infinity,
      );
    }
    for (const day of dailySummaries) {
      expect(day.restingHeartRate).toBeGreaterThan(40);
      expect(day.maxHeartRate).toBeLessThanOrEqual(HEART_RATE_MAX);
      expect(day.bodyBatteryHighest).toBeLessThanOrEqual(BODY_BATTERY_MAX);
      expect(day.bodyBatteryLowest ?? Infinity).toBeLessThan(
        day.bodyBatteryHighest ?? 0,
      );
    }
  });

  it("runs three to four times a week over the last five weeks, reaching 10 km", () => {
    const weeks = [...weeklyRuns(addDays(FAST_PHASE_START, 7)).values()];
    expect(weeks.length).toBeGreaterThanOrEqual(4);
    for (const week of weeks.slice(1, -1)) {
      expect(week.runs).toBeGreaterThanOrEqual(3);
      expect(week.runs).toBeLessThanOrEqual(4);
    }
    const longest = Math.max(...activities.map((run) => run.distanceM ?? 0));
    expect(longest).toBe(LONG_RUN_TARGET_M);
    expect(activities.every((run) => isRun(run.typeKey))).toBe(true);
  });

  it("gets fitter as the weight drops: lower resting heart rate, faster pace", () => {
    const average = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / values.length;
    const restingOf = (from: number, to: number) =>
      average(
        dailySummaries.slice(from, to).map((day) => day.restingHeartRate ?? 0),
      );
    expect(restingOf(-30, dailySummaries.length)).toBeLessThan(
      restingOf(0, 30) - 4,
    );
    const paceOf = (runs: typeof activities) =>
      average(runs.map((run) => 1000 / (run.averageSpeedMps ?? 1)));
    expect(paceOf(activities.slice(-8))).toBeLessThan(
      paceOf(activities.slice(0, 8)) - 30,
    );
  });

  it("gives every run a unique identifier and a raw payload", () => {
    const ids = new Set(activities.map((run) => run.activityId));
    expect(ids.size).toBe(activities.length);
    expect(activities[0]?.rawPayload).toMatchObject({ demo: true });
    expect(dailySummaries[0]?.rawPayload).toMatchObject({ demo: true });
  });
});
