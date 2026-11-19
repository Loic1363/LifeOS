import {
  type GarminActivitiesResponse,
  type GarminDaysResponse,
  type GarminStatusResponse,
  type GarminSyncResponse,
  type RunningWeeksResponse,
  garminActivitiesResponseSchema,
  garminDaysResponseSchema,
  garminStatusResponseSchema,
  garminSyncResponseSchema,
  runningWeeksResponseSchema,
} from "@lifeos/contracts";
import type { GarminStatusView } from "../../application/garmin/get-garmin-status.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import type { GarminDay } from "../../domain/garmin/garmin-day.js";
import type {
  GarminActivity,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import type { GarminSyncEntry } from "../../domain/garmin/garmin-sync.js";
import { activityDate } from "../../domain/garmin/running-distance.js";
import type { RunningWeek } from "../../domain/garmin/running-weeks.js";
import { isRun, paceSecondsPerKm } from "../../domain/garmin/runs.js";
import { optionalQuantityValue } from "../precision/response-precision.js";

function syncFields(entry: GarminSyncEntry): unknown {
  return {
    id: entry.id,
    trigger: entry.trigger,
    startedAt: entry.startedAt.toISOString(),
    finishedAt: entry.finishedAt?.toISOString() ?? null,
    from: formatCalendarDate(entry.from),
    to: formatCalendarDate(entry.to),
    outcome: entry.outcome,
    errorCode: entry.errorCode,
    requests: entry.requests,
    counts: entry.counts,
  };
}

function optionalSyncFields(entry: GarminSyncEntry | null): unknown {
  return entry === null ? null : syncFields(entry);
}

export function toGarminSyncResponse(
  entry: GarminSyncEntry,
): GarminSyncResponse {
  return garminSyncResponseSchema.parse({ sync: syncFields(entry) });
}

export function toGarminStatusResponse(
  view: GarminStatusView,
): GarminStatusResponse {
  return garminStatusResponseSchema.parse({
    configured: view.configured,
    keyExpiresOn:
      view.keyExpiresOn === null ? null : formatCalendarDate(view.keyExpiresOn),
    keyDaysLeft: view.keyDaysLeft,
    state: view.running === null ? "idle" : "running",
    running: optionalSyncFields(view.running),
    lastSync: optionalSyncFields(view.lastSync),
    lastSuccessAt: view.lastSuccessAt?.toISOString() ?? null,
    syncIntervalMinutes: view.syncIntervalMinutes,
  });
}

function nightFields(sleep: GarminSleep | null): unknown {
  return sleep === null
    ? null
    : {
        score: sleep.score,
        totalSeconds: sleep.totalSeconds,
        deepSeconds: sleep.deepSeconds,
        lightSeconds: sleep.lightSeconds,
        remSeconds: sleep.remSeconds,
        awakeSeconds: sleep.awakeSeconds,
        startLocal: sleep.startLocal,
        endLocal: sleep.endLocal,
      };
}

function dayFields(day: GarminDay): unknown {
  const summary = day.summary;
  return {
    date: formatCalendarDate(day.date),
    steps: summary?.steps ?? null,
    restingHeartRate: summary?.restingHeartRate ?? null,
    minHeartRate: summary?.minHeartRate ?? null,
    maxHeartRate: summary?.maxHeartRate ?? null,
    averageStress: summary?.averageStress ?? null,
    bodyBatteryHighest: summary?.bodyBatteryHighest ?? null,
    bodyBatteryLowest: summary?.bodyBatteryLowest ?? null,
    activeKcal: summary?.activeKcal ?? null,
    moderateIntensityMinutes: summary?.moderateIntensityMinutes ?? null,
    vigorousIntensityMinutes: summary?.vigorousIntensityMinutes ?? null,
    sleep: nightFields(day.sleep),
    running: day.running,
  };
}

export function toGarminDaysResponse(
  days: readonly GarminDay[],
): GarminDaysResponse {
  return garminDaysResponseSchema.parse({ days: days.map(dayFields) });
}

function activityFields(activity: GarminActivity): unknown {
  return {
    activityId: activity.activityId,
    typeKey: activity.typeKey,
    name: activity.name,
    isRun: isRun(activity.typeKey),
    date: formatCalendarDate(activityDate(activity)),
    startLocal: activity.startLocal,
    startUtc: activity.startUtc.toISOString(),
    distanceM: optionalQuantityValue(activity.distanceM),
    durationSeconds: optionalQuantityValue(activity.durationSeconds),
    movingDurationSeconds: optionalQuantityValue(
      activity.movingDurationSeconds,
    ),
    averageSpeedMps: optionalQuantityValue(activity.averageSpeedMps),
    paceSecondsPerKm: paceSecondsPerKm(activity.averageSpeedMps),
    averageHeartRate: optionalQuantityValue(activity.averageHeartRate),
    maxHeartRate: optionalQuantityValue(activity.maxHeartRate),
    calories: optionalQuantityValue(activity.calories),
    elevationGainM: optionalQuantityValue(activity.elevationGainM),
  };
}

export function toGarminActivitiesResponse(
  activities: readonly GarminActivity[],
): GarminActivitiesResponse {
  return garminActivitiesResponseSchema.parse({
    activities: activities.map(activityFields),
  });
}

function runningWeekFields(week: RunningWeek): unknown {
  return {
    isoWeek: formatIsoWeek(week.week),
    from: formatCalendarDate(week.from),
    to: formatCalendarDate(week.to),
    distanceM: week.distanceM,
    runs: week.runs,
  };
}

export function toRunningWeeksResponse(
  weeks: readonly RunningWeek[],
): RunningWeeksResponse {
  return runningWeeksResponseSchema.parse({
    weeks: weeks.map(runningWeekFields),
  });
}
