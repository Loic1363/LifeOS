import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import type { GarminActivity } from "./garmin-records.js";
import { garminDays } from "./garmin-day.js";
import {
  finiteOrNull,
  nonNegativeOrNull,
  wholeNonNegativeOrNull,
  wholeWithinOrNull,
} from "./garmin-values.js";
import { keyDaysLeft } from "./key-expiry.js";
import {
  dateOfLocalDateTime,
  localDateTimeFromShiftedEpoch,
  localDateTimeOf,
  parseLocalDateTime,
} from "./local-date-time.js";
import { activityDate, runningTotal } from "./running-distance.js";
import { runningWeeks } from "./running-weeks.js";
import { isRun, paceSecondsPerKm } from "./runs.js";

function activity(
  overrides: Partial<GarminActivity> & Pick<GarminActivity, "startLocal">,
): GarminActivity {
  return {
    activityId: 1,
    activityUuid: null,
    typeKey: "running",
    name: null,
    startUtc: new Date("2026-11-10T06:00:00Z"),
    distanceM: 5000,
    durationSeconds: 1800,
    movingDurationSeconds: 1790,
    averageSpeedMps: 2.78,
    averageHeartRate: 150,
    maxHeartRate: 170,
    calories: 400,
    elevationGainM: 20,
    rawPayload: {},
    ...overrides,
  };
}

const MONDAY = unsafeCalendarDate(2026, 11, 9);
const TUESDAY = unsafeCalendarDate(2026, 11, 10);
const THURSDAY = unsafeCalendarDate(2026, 11, 12);

const ACTIVITIES = [
  activity({ activityId: 1, startLocal: localDateTimeOf(TUESDAY, 7, 0) }),
  activity({
    activityId: 2,
    startLocal: localDateTimeOf(TUESDAY, 18, 30),
    typeKey: "trail_running",
    distanceM: 3200.25,
  }),
  activity({
    activityId: 3,
    startLocal: localDateTimeOf(TUESDAY, 12, 0),
    typeKey: "cycling",
    distanceM: 30000,
  }),
  activity({
    activityId: 4,
    startLocal: localDateTimeOf(THURSDAY, 7, 0),
    distanceM: null,
  }),
  activity({
    activityId: 5,
    startLocal: localDateTimeOf(unsafeCalendarDate(2026, 11, 2), 7, 0),
    distanceM: 10000,
  }),
];

describe("local date and time", () => {
  it("accepts a wall time and refuses anything else", () => {
    expect(parseLocalDateTime("2026-11-12T23:40:00")).toBe(
      "2026-11-12T23:40:00",
    );
    expect(parseLocalDateTime("2026-02-30T23:40:00")).toBeNull();
    expect(parseLocalDateTime("2026-11-12 23:40:00")).toBeNull();
    expect(parseLocalDateTime("2026-11-12T24:00:00")).toBeNull();
  });

  it("reads a local-shifted epoch as wall time", () => {
    expect(
      localDateTimeFromShiftedEpoch(Date.UTC(2026, 10, 12, 23, 40, 15)),
    ).toBe("2026-11-12T23:40:15");
    expect(localDateTimeFromShiftedEpoch(Number.NaN)).toBeNull();
  });

  it("gives the calendar date of a wall time", () => {
    expect(
      formatCalendarDate(dateOfLocalDateTime(localDateTimeOf(THURSDAY, 7, 5))),
    ).toBe("2026-11-12");
  });
});

describe("Garmin values", () => {
  it("drops values that are not finite or out of range", () => {
    expect(finiteOrNull(Number.POSITIVE_INFINITY)).toBeNull();
    expect(finiteOrNull(-2)).toBe(-2);
    expect(nonNegativeOrNull(-1)).toBeNull();
    expect(nonNegativeOrNull(0)).toBe(0);
    expect(wholeNonNegativeOrNull(51.6)).toBe(52);
    expect(wholeNonNegativeOrNull(null)).toBeNull();
    expect(wholeWithinOrNull(101, 0, 100)).toBeNull();
    expect(wholeWithinOrNull(-2, 0, 100)).toBeNull();
    expect(wholeWithinOrNull(78, 0, 100)).toBe(78);
  });
});

describe("runs", () => {
  it("counts running and trail running as runs", () => {
    expect(isRun("running")).toBe(true);
    expect(isRun("trail_running")).toBe(true);
    expect(isRun("cycling")).toBe(false);
    expect(isRun("walking")).toBe(false);
  });

  it("derives the pace from the average speed", () => {
    expect(paceSecondsPerKm(3.1)).toBe(322.58);
    expect(paceSecondsPerKm(0)).toBeNull();
    expect(paceSecondsPerKm(null)).toBeNull();
  });
});

describe("runningTotal", () => {
  it("sums the runs of a date range and ignores other sports", () => {
    expect(runningTotal(ACTIVITIES, TUESDAY, TUESDAY)).toEqual({
      distanceM: 8200.3,
      runs: 2,
    });
    expect(runningTotal(ACTIVITIES, THURSDAY, THURSDAY)).toEqual({
      distanceM: 0,
      runs: 1,
    });
    expect(ACTIVITIES.map(activityDate).map(formatCalendarDate)[0]).toBe(
      "2026-11-10",
    );
  });
});

describe("runningWeeks", () => {
  it("sums each ISO week and cuts the last one at the through day", () => {
    const weeks = runningWeeks(
      [
        { year: 2026, week: 45 },
        { year: 2026, week: 46 },
      ],
      ACTIVITIES,
      TUESDAY,
    ).map((week) => ({
      from: formatCalendarDate(week.from),
      to: formatCalendarDate(week.to),
      distanceM: week.distanceM,
      runs: week.runs,
    }));

    expect(weeks).toEqual([
      { from: "2026-11-02", to: "2026-11-08", distanceM: 10000, runs: 1 },
      { from: "2026-11-09", to: "2026-11-10", distanceM: 8200.3, runs: 2 },
    ]);
  });

  it("keeps whole weeks without a through day", () => {
    const [week] = runningWeeks([{ year: 2026, week: 46 }], ACTIVITIES, null);

    expect(week?.runs).toBe(3);
    expect(week === undefined ? null : formatCalendarDate(week.to)).toBe(
      "2026-11-15",
    );
  });
});

describe("garminDays", () => {
  it("gives one day per date with its records or nulls", () => {
    const days = garminDays(MONDAY, TUESDAY, [], [], ACTIVITIES);

    expect(days.map((day) => formatCalendarDate(day.date))).toEqual([
      "2026-11-09",
      "2026-11-10",
    ]);
    expect(days[0]).toMatchObject({
      summary: null,
      sleep: null,
      running: { distanceM: 0, runs: 0 },
    });
    expect(days[1]?.running.runs).toBe(2);
  });
});

describe("keyDaysLeft", () => {
  it("counts the days until the key expires", () => {
    expect(keyDaysLeft(unsafeCalendarDate(2026, 11, 27), MONDAY)).toBe(18);
    expect(keyDaysLeft(MONDAY, TUESDAY)).toBe(-1);
    expect(keyDaysLeft(null, MONDAY)).toBeNull();
  });
});
