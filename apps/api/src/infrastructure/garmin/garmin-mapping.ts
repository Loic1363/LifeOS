import {
  type CalendarDate,
  parseCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  BODY_BATTERY_MAX,
  BODY_BATTERY_MIN,
  HEART_RATE_MAX,
  SLEEP_SCORE_MAX,
  SLEEP_SCORE_MIN,
  STRESS_LEVEL_MAX,
  STRESS_LEVEL_MIN,
} from "../../domain/garmin/garmin-bounds.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import {
  nonNegativeOrNull,
  wholeNonNegativeOrNull,
  wholeWithinOrNull,
} from "../../domain/garmin/garmin-values.js";
import {
  type LocalDateTime,
  localDateTimeFromShiftedEpoch,
  parseLocalDateTime,
} from "../../domain/garmin/local-date-time.js";
import {
  type JsonObject,
  asObject,
  readNumber,
  readString,
} from "./json-reader.js";

const WALL_TIME_LENGTH = "YYYY-MM-DDTHH:MM:SS".length;
const UNKNOWN_ACTIVITY_TYPE = "unknown";

function calendarDateOf(text: string | null): CalendarDate | null {
  if (text === null) {
    return null;
  }
  const parsed = parseCalendarDate(text);
  return parsed.ok ? parsed.value : null;
}

export function wallTimeOf(text: string | null): LocalDateTime | null {
  if (text === null) {
    return null;
  }
  return parseLocalDateTime(text.replace(" ", "T").slice(0, WALL_TIME_LENGTH));
}

export function instantOfGmtText(text: string | null): Date | null {
  const wallTime = wallTimeOf(text);
  return wallTime === null ? null : new Date(`${wallTime}Z`);
}

function instantOfEpoch(milliseconds: number | null): Date | null {
  return milliseconds === null ? null : new Date(milliseconds);
}

function heartRate(value: number | null): number | null {
  return wholeWithinOrNull(value, 0, HEART_RATE_MAX);
}

function activityHeartRate(value: number | null): number | null {
  const rate = nonNegativeOrNull(value);
  return rate !== null && rate <= HEART_RATE_MAX ? rate : null;
}

function positiveIdentifier(value: number | null): number | null {
  return value !== null && Number.isSafeInteger(value) && value > 0
    ? value
    : null;
}

export function toDailySummary(item: JsonObject): GarminDailySummary | null {
  const date = calendarDateOf(readString(item, "calendarDate"));
  if (date === null) {
    return null;
  }
  return {
    date,
    garminUuid: readString(item, "uuid"),
    steps: wholeNonNegativeOrNull(
      readNumber(item, "movement", "steps", "value"),
    ),
    restingHeartRate: heartRate(readNumber(item, "heartRate", "restingValue")),
    minHeartRate: heartRate(readNumber(item, "heartRate", "minValue")),
    maxHeartRate: heartRate(readNumber(item, "heartRate", "maxValue")),
    averageStress: wholeWithinOrNull(
      readNumber(item, "stress", "avgLevel"),
      STRESS_LEVEL_MIN,
      STRESS_LEVEL_MAX,
    ),
    bodyBatteryHighest: wholeWithinOrNull(
      readNumber(item, "bodyBattery", "maxValue"),
      BODY_BATTERY_MIN,
      BODY_BATTERY_MAX,
    ),
    bodyBatteryLowest: wholeWithinOrNull(
      readNumber(item, "bodyBattery", "minValue"),
      BODY_BATTERY_MIN,
      BODY_BATTERY_MAX,
    ),
    activeKcal: wholeNonNegativeOrNull(
      readNumber(item, "calories", "burnedActive"),
    ),
    moderateIntensityMinutes: wholeNonNegativeOrNull(
      readNumber(item, "intensityMinutes", "moderate"),
    ),
    vigorousIntensityMinutes: wholeNonNegativeOrNull(
      readNumber(item, "intensityMinutes", "vigorous"),
    ),
    rawPayload: item,
  };
}

export function sleepStartUtc(item: JsonObject): Date | null {
  return instantOfEpoch(readNumber(item, "sleepStartTimestampGMT"));
}

export function sleepEndUtc(item: JsonObject): Date | null {
  return instantOfEpoch(readNumber(item, "sleepEndTimestampGMT"));
}

export function toSleep(item: JsonObject): GarminSleep | null {
  const date = calendarDateOf(readString(item, "calendarDate"));
  if (date === null) {
    return null;
  }
  const localStart = readNumber(item, "sleepStartTimestampLocal");
  const localEnd = readNumber(item, "sleepEndTimestampLocal");
  return {
    date,
    garminSleepId: positiveIdentifier(readNumber(item, "id")),
    score: wholeWithinOrNull(
      readNumber(item, "sleepScores", "overall", "value"),
      SLEEP_SCORE_MIN,
      SLEEP_SCORE_MAX,
    ),
    totalSeconds: wholeNonNegativeOrNull(readNumber(item, "sleepTimeSeconds")),
    deepSeconds: wholeNonNegativeOrNull(readNumber(item, "deepSleepSeconds")),
    lightSeconds: wholeNonNegativeOrNull(readNumber(item, "lightSleepSeconds")),
    remSeconds: wholeNonNegativeOrNull(readNumber(item, "remSleepSeconds")),
    awakeSeconds: wholeNonNegativeOrNull(readNumber(item, "awakeSleepSeconds")),
    startUtc: sleepStartUtc(item),
    endUtc: sleepEndUtc(item),
    startLocal:
      localStart === null ? null : localDateTimeFromShiftedEpoch(localStart),
    endLocal:
      localEnd === null ? null : localDateTimeFromShiftedEpoch(localEnd),
    rawPayload: item,
  };
}

export function activityIdOf(item: JsonObject): number | null {
  return positiveIdentifier(readNumber(item, "activityId"));
}

export function activityNeedsDetail(item: JsonObject): boolean {
  return (
    activityIdOf(item) !== null &&
    (wallTimeOf(readString(item, "startTimeLocal")) === null ||
      (instantOfGmtText(readString(item, "startTimeGMT")) === null &&
        readNumber(item, "beginTimestamp") === null))
  );
}

export function activityStartUtc(item: JsonObject): Date | null {
  return (
    instantOfGmtText(readString(item, "startTimeGMT")) ??
    instantOfEpoch(readNumber(item, "beginTimestamp"))
  );
}

export function toActivity(item: JsonObject): GarminActivity | null {
  const activityId = activityIdOf(item);
  const startLocal = wallTimeOf(readString(item, "startTimeLocal"));
  const startUtc = activityStartUtc(item);
  if (activityId === null || startLocal === null || startUtc === null) {
    return null;
  }
  return {
    activityId,
    activityUuid: readString(item, "activityUUID"),
    typeKey:
      readString(item, "activityType", "typeKey") ?? UNKNOWN_ACTIVITY_TYPE,
    name: readString(item, "activityName"),
    startLocal,
    startUtc,
    distanceM: nonNegativeOrNull(readNumber(item, "distance")),
    durationSeconds: nonNegativeOrNull(readNumber(item, "duration")),
    movingDurationSeconds: nonNegativeOrNull(
      readNumber(item, "movingDuration"),
    ),
    averageSpeedMps: nonNegativeOrNull(readNumber(item, "averageSpeed")),
    averageHeartRate: activityHeartRate(readNumber(item, "averageHR")),
    maxHeartRate: activityHeartRate(readNumber(item, "maxHR")),
    calories: nonNegativeOrNull(readNumber(item, "calories")),
    elevationGainM: nonNegativeOrNull(readNumber(item, "elevationGain")),
    rawPayload: item,
  };
}

function firstPresent(
  ...values: readonly (string | number | null)[]
): string | number | null {
  return values.find((value) => value !== null) ?? null;
}

export function withActivityDetail(
  item: JsonObject,
  detail: JsonObject,
): JsonObject {
  const summary = asObject(detail["summaryDTO"]) ?? {};
  const fromSummary = (key: string) => readNumber(summary, key);
  return {
    ...item,
    activityUUID: firstPresent(
      readString(item, "activityUUID"),
      readString(detail, "activityUUID", "uuid"),
    ),
    activityName: firstPresent(
      readString(item, "activityName"),
      readString(detail, "activityName"),
    ),
    activityType: asObject(item["activityType"]) ?? {
      typeKey: readString(detail, "activityTypeDTO", "typeKey"),
    },
    startTimeLocal: firstPresent(
      readString(item, "startTimeLocal"),
      readString(summary, "startTimeLocal"),
    ),
    startTimeGMT: firstPresent(
      readString(item, "startTimeGMT"),
      readString(summary, "startTimeGMT"),
    ),
    distance: firstPresent(
      readNumber(item, "distance"),
      fromSummary("distance"),
    ),
    duration: firstPresent(
      readNumber(item, "duration"),
      fromSummary("duration"),
    ),
    movingDuration: firstPresent(
      readNumber(item, "movingDuration"),
      fromSummary("movingDuration"),
    ),
    averageSpeed: firstPresent(
      readNumber(item, "averageSpeed"),
      fromSummary("averageSpeed"),
    ),
    averageHR: firstPresent(
      readNumber(item, "averageHR"),
      fromSummary("averageHR"),
    ),
    maxHR: firstPresent(readNumber(item, "maxHR"), fromSummary("maxHR")),
    calories: firstPresent(
      readNumber(item, "calories"),
      fromSummary("calories"),
    ),
    elevationGain: firstPresent(
      readNumber(item, "elevationGain"),
      fromSummary("elevationGain"),
    ),
    activityDetail: detail,
  };
}
