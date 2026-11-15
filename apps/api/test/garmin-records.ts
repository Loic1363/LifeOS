import {
  type CalendarDate,
  formatCalendarDate,
} from "../src/domain/calendar/calendar-date.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../src/domain/garmin/garmin-records.js";
import { localDateTimeOf } from "../src/domain/garmin/local-date-time.js";

export function testDailySummary(
  date: CalendarDate,
  overrides: Partial<GarminDailySummary> = {},
): GarminDailySummary {
  const steps = overrides.steps ?? 8000;
  return {
    date,
    garminUuid: `summary-${formatCalendarDate(date)}`,
    steps,
    restingHeartRate: 55,
    minHeartRate: 48,
    maxHeartRate: 150,
    averageStress: 30,
    bodyBatteryHighest: 85,
    bodyBatteryLowest: 20,
    activeKcal: 500,
    moderateIntensityMinutes: 20,
    vigorousIntensityMinutes: 10,
    rawPayload: {
      calendarDate: formatCalendarDate(date),
      movement: { steps: { value: steps } },
    },
    ...overrides,
  };
}

export function testSleep(
  date: CalendarDate,
  overrides: Partial<GarminSleep> = {},
): GarminSleep {
  const score = overrides.score ?? 75;
  return {
    date,
    garminSleepId: 5000,
    score,
    totalSeconds: 25200,
    deepSeconds: 5400,
    lightSeconds: 14000,
    remSeconds: 5800,
    awakeSeconds: 900,
    startUtc: new Date("2026-11-09T22:30:00Z"),
    endUtc: new Date("2026-11-10T06:05:00Z"),
    startLocal: localDateTimeOf(date, 0, 30),
    endLocal: localDateTimeOf(date, 7, 5),
    rawPayload: {
      calendarDate: formatCalendarDate(date),
      sleepScores: { overall: { value: score } },
    },
    ...overrides,
  };
}

export function testActivity(
  activityId: number,
  date: CalendarDate,
  overrides: Partial<GarminActivity> = {},
): GarminActivity {
  const distanceM = overrides.distanceM ?? 8000;
  return {
    activityId,
    activityUuid: `activity-${String(activityId)}`,
    typeKey: "running",
    name: "Evening run",
    startLocal: localDateTimeOf(date, 18, 30),
    startUtc: new Date(`${formatCalendarDate(date)}T17:30:00Z`),
    distanceM,
    durationSeconds: 2640,
    movingDurationSeconds: 2600,
    averageSpeedMps: 3.03,
    averageHeartRate: 148,
    maxHeartRate: 171,
    calories: 610,
    elevationGainM: 42,
    rawPayload: { activityId, distance: distanceM },
    ...overrides,
  };
}
