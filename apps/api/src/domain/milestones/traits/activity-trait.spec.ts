import { describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
} from "../../../../test/garmin-records.js";
import { addDays, unsafeCalendarDate } from "../../calendar/calendar-date.js";
import { activityReading, weeklyRunningTargetKm } from "./activity-trait.js";
import { stateReached } from "./trait.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);

describe("activityReading", () => {
  it("is the distance run per week over four weeks against 25 % and 75 % of the weekly goal", () => {
    const activities = [
      testActivity(1, SUNDAY, { distanceM: 30000 }),
      testActivity(2, addDays(SUNDAY, -27), { distanceM: 30000 }),
      testActivity(3, addDays(SUNDAY, -28), { distanceM: 30000 }),
      testActivity(4, addDays(SUNDAY, -3), {
        distanceM: 30000,
        typeKey: "cycling",
      }),
    ];

    expect(activityReading([], activities, 20, SUNDAY)).toEqual({
      kind: "measured",
      value: 15,
      lower: 5,
      upper: 15,
    });
  });

  it("reaches slow, normal and brisk at the thresholds", () => {
    const reading = (distanceM: number) =>
      activityReading([], [testActivity(1, SUNDAY, { distanceM })], 20, SUNDAY);

    expect(stateReached("activity", reading(19900))).toBe(0);
    expect(stateReached("activity", reading(20000))).toBe(1);
    expect(stateReached("activity", reading(59900))).toBe(1);
    expect(stateReached("activity", reading(60000))).toBe(2);
  });

  it("uses the distance of the score without a running goal", () => {
    expect(weeklyRunningTargetKm(null)).toBeCloseTo(9.333333, 5);
    expect(weeklyRunningTargetKm(20)).toBe(20);
    expect(
      activityReading([testDailySummary(SUNDAY)], [], null, SUNDAY).lower,
    ).toBeCloseTo(2.333333, 5);
  });

  it("is slow, not without data, when the watch was worn and nothing was run", () => {
    expect(activityReading([testDailySummary(SUNDAY)], [], 20, SUNDAY)).toEqual(
      { kind: "measured", value: 0, lower: 5, upper: 15 },
    );
  });

  it("has no data without a synced day and without a run in the four weeks", () => {
    expect(
      activityReading(
        [testDailySummary(addDays(SUNDAY, -28))],
        [testActivity(1, addDays(SUNDAY, -28))],
        20,
        SUNDAY,
      ).kind,
    ).toBe("no_data");
  });
});
