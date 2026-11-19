import { z } from "zod";
import {
  calendarDateSchema,
  instantSchema,
  isoWeekSchema,
} from "../common/calendar.js";

export const GARMIN_HISTORY_START = "2026-04-16";
export const GARMIN_RESYNC_OVERLAP_DAYS = 3;
export const GARMIN_KEY_EXPIRY_WARNING_DAYS = 14;
export const GARMIN_DAY_RANGE_MAX_DAYS = 366;
export const GARMIN_ACTIVITY_RANGE_MAX_DAYS = 366;
export const RUNNING_WEEK_RANGE_MAX_WEEKS = 104;
export const RUN_TYPE_KEYS = ["running", "trail_running"] as const;
export const SLEEP_SCORE_MIN = 0;
export const SLEEP_SCORE_MAX = 100;

export const GARMIN_SYNC_TRIGGERS = ["manual", "scheduled"] as const;
export const GARMIN_SYNC_OUTCOMES = ["running", "succeeded", "failed"] as const;
export const GARMIN_SYNC_ERROR_CODES = [
  "not_configured",
  "key_rejected",
  "rate_limited",
  "garmin_unavailable",
  "unexpected_response",
  "interrupted",
] as const;
export const GARMIN_SYNC_STATES = ["idle", "running"] as const;

export const LOCAL_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

export const localDateTimeSchema = z
  .string()
  .regex(
    LOCAL_DATE_TIME_PATTERN,
    "must be a local date and time in YYYY-MM-DDTHH:MM:SS format",
  );

const countSchema = z.int().min(0);
const nullableCount = countSchema.nullable();
const nullableNonNegative = z.number().min(0).nullable();

export const garminSyncTriggerSchema = z.enum(GARMIN_SYNC_TRIGGERS);
export const garminSyncOutcomeSchema = z.enum(GARMIN_SYNC_OUTCOMES);
export const garminSyncErrorCodeSchema = z.enum(GARMIN_SYNC_ERROR_CODES);

export const resourceCountsSchema = z.strictObject({
  created: countSchema,
  updated: countSchema,
});

export const garminSyncSchema = z.strictObject({
  id: z.int().min(1),
  trigger: garminSyncTriggerSchema,
  startedAt: instantSchema,
  finishedAt: instantSchema.nullable(),
  from: calendarDateSchema,
  to: calendarDateSchema,
  outcome: garminSyncOutcomeSchema,
  errorCode: garminSyncErrorCodeSchema.nullable(),
  requests: countSchema,
  counts: z.strictObject({
    dailySummaries: resourceCountsSchema,
    sleep: resourceCountsSchema,
    activities: resourceCountsSchema,
  }),
});

export const garminSyncResponseSchema = z.strictObject({
  sync: garminSyncSchema,
});

export const garminStatusResponseSchema = z.strictObject({
  configured: z.boolean(),
  keyExpiresOn: calendarDateSchema.nullable(),
  keyDaysLeft: z.int().nullable(),
  state: z.enum(GARMIN_SYNC_STATES),
  running: garminSyncSchema.nullable(),
  lastSync: garminSyncSchema.nullable(),
  lastSuccessAt: instantSchema.nullable(),
  syncIntervalMinutes: z.int().min(0),
});

export const garminDayRangeQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const garminNightSchema = z.strictObject({
  score: z.int().min(SLEEP_SCORE_MIN).max(SLEEP_SCORE_MAX).nullable(),
  totalSeconds: nullableCount,
  deepSeconds: nullableCount,
  lightSeconds: nullableCount,
  remSeconds: nullableCount,
  awakeSeconds: nullableCount,
  startLocal: localDateTimeSchema.nullable(),
  endLocal: localDateTimeSchema.nullable(),
});

export const garminDayRunningSchema = z.strictObject({
  distanceM: z.number().min(0),
  runs: countSchema,
});

export const garminDaySchema = z.strictObject({
  date: calendarDateSchema,
  steps: nullableCount,
  restingHeartRate: nullableCount,
  minHeartRate: nullableCount,
  maxHeartRate: nullableCount,
  averageStress: nullableCount,
  bodyBatteryHighest: nullableCount,
  bodyBatteryLowest: nullableCount,
  activeKcal: nullableCount,
  moderateIntensityMinutes: nullableCount,
  vigorousIntensityMinutes: nullableCount,
  sleep: garminNightSchema.nullable(),
  running: garminDayRunningSchema,
});

export const garminDaysResponseSchema = z.strictObject({
  days: z.array(garminDaySchema),
});

export const garminActivitiesQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  runs: z.enum(["true", "false"]).optional(),
});

export const garminActivitySchema = z.strictObject({
  activityId: z.int().min(1),
  typeKey: z.string(),
  name: z.string().nullable(),
  isRun: z.boolean(),
  date: calendarDateSchema,
  startLocal: localDateTimeSchema,
  startUtc: instantSchema,
  distanceM: nullableNonNegative,
  durationSeconds: nullableNonNegative,
  movingDurationSeconds: nullableNonNegative,
  averageSpeedMps: nullableNonNegative,
  paceSecondsPerKm: nullableNonNegative,
  averageHeartRate: nullableNonNegative,
  maxHeartRate: nullableNonNegative,
  calories: nullableNonNegative,
  elevationGainM: nullableNonNegative,
});

export const garminActivitiesResponseSchema = z.strictObject({
  activities: z.array(garminActivitySchema),
});

export const runningWeeksQuerySchema = z.strictObject({
  from: isoWeekSchema,
  to: isoWeekSchema,
  through: calendarDateSchema.optional(),
});

export const runningWeekSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  distanceM: z.number().min(0),
  runs: countSchema,
});

export const runningWeeksResponseSchema = z.strictObject({
  weeks: z.array(runningWeekSchema),
});

export type GarminSyncTrigger = z.infer<typeof garminSyncTriggerSchema>;
export type GarminSyncOutcome = z.infer<typeof garminSyncOutcomeSchema>;
export type GarminSyncErrorCode = z.infer<typeof garminSyncErrorCodeSchema>;
export type ResourceCounts = z.infer<typeof resourceCountsSchema>;
export type GarminSync = z.infer<typeof garminSyncSchema>;
export type GarminSyncResponse = z.infer<typeof garminSyncResponseSchema>;
export type GarminStatusResponse = z.infer<typeof garminStatusResponseSchema>;
export type GarminDayRangeQuery = z.infer<typeof garminDayRangeQuerySchema>;
export type GarminNight = z.infer<typeof garminNightSchema>;
export type GarminDayRunning = z.infer<typeof garminDayRunningSchema>;
export type GarminDay = z.infer<typeof garminDaySchema>;
export type GarminDaysResponse = z.infer<typeof garminDaysResponseSchema>;
export type GarminActivitiesQuery = z.infer<typeof garminActivitiesQuerySchema>;
export type GarminActivity = z.infer<typeof garminActivitySchema>;
export type GarminActivitiesResponse = z.infer<
  typeof garminActivitiesResponseSchema
>;
export type RunningWeeksQuery = z.infer<typeof runningWeeksQuerySchema>;
export type RunningWeek = z.infer<typeof runningWeekSchema>;
export type RunningWeeksResponse = z.infer<typeof runningWeeksResponseSchema>;
