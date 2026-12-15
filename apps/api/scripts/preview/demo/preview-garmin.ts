import type { ReplaceDayInput } from "../../../src/application/day-log/replace-day.ts";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import { instantOfLocalTime } from "../../../src/domain/calendar/local-day.ts";
import {
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
} from "../../../src/domain/calendar/time-of-day.ts";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminRecords,
  GarminSleep,
} from "../../../src/domain/garmin/garmin-records.ts";
import {
  type LocalDateTime,
  localDateTimeOf,
} from "../../../src/domain/garmin/local-date-time.ts";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../../src/domain/numbers/seeded-random.ts";
import { HIKE_DAYS_AGO, wentOutInTheEvening } from "./preview-days.ts";
import { minutesSleptAfter, sleepScoreLostAfter } from "./preview-links.ts";
import {
  PREVIEW_SEED,
  type PreviewDay,
  isOnWeeklyCycle,
  previewDays,
  rounded,
} from "./preview-period.ts";

export const PREVIEW_ACTIVITY_ID_BASE = 710_000_000;
export const EVENING_RUN_CYCLE = [0, 3] as const;
export const LONG_RUN_CYCLE = [5] as const;
export const HIKE_STEPS = 26_480;

const GARMIN_SEED = PREVIEW_SEED + 2;
const SECONDS_PER_MINUTE = 60;
const METRES_PER_KILOMETRE = 1000;
const SKIPPED_RUN_CHANCE = 0.1;
const STEPS_PER_RUN_METRE = 1.3;
const KILOCALORIES_PER_RUN_KILOMETRE = 70;
const EVENING_RUN_MINUTE = 18 * MINUTES_PER_HOUR + 45;
const LONG_RUN_MINUTE = 9 * MINUTES_PER_HOUR + 30;

interface PlannedRun {
  readonly name: string;
  readonly distanceM: number;
  readonly minuteOfDay: number;
}

function plannedRun(day: PreviewDay, random: SeededRandom): PlannedRun | null {
  if (day.daysAgo === 0 || random.chance(SKIPPED_RUN_CHANCE)) {
    return null;
  }
  if (isOnWeeklyCycle(day.daysAgo, LONG_RUN_CYCLE)) {
    return {
      name: "Long run",
      distanceM: rounded(
        8000 + 5000 * day.progress + random.between(-400, 400),
        -1,
      ),
      minuteOfDay: LONG_RUN_MINUTE,
    };
  }
  if (isOnWeeklyCycle(day.daysAgo, EVENING_RUN_CYCLE)) {
    return {
      name: "Evening run",
      distanceM: rounded(
        4500 + 1500 * day.progress + random.between(0, 1200),
        -1,
      ),
      minuteOfDay: EVENING_RUN_MINUTE,
    };
  }
  return null;
}

function localAt(date: CalendarDate, minuteOfDay: number): LocalDateTime {
  const dayShift = Math.floor(minuteOfDay / MINUTES_PER_DAY);
  const minute = minuteOfDay - dayShift * MINUTES_PER_DAY;
  return localDateTimeOf(
    addDays(date, dayShift),
    Math.floor(minute / MINUTES_PER_HOUR),
    minute % MINUTES_PER_HOUR,
  );
}

function instantAt(date: CalendarDate, minuteOfDay: number): Date {
  const dayShift = Math.floor(minuteOfDay / MINUTES_PER_DAY);
  return instantOfLocalTime(
    addDays(date, dayShift),
    minuteOfDay - dayShift * MINUTES_PER_DAY,
  );
}

function previewRun(
  activityId: number,
  day: PreviewDay,
  plan: PlannedRun,
  random: SeededRandom,
): GarminActivity {
  const paceSecondsPerKm = 385 - 45 * day.progress + random.between(-8, 8);
  const durationSeconds = rounded(
    (plan.distanceM / METRES_PER_KILOMETRE) * paceSecondsPerKm,
    1,
  );
  const averageHeartRate = rounded(random.between(140, 155));
  const values = {
    distanceM: plan.distanceM,
    durationSeconds,
    movingDurationSeconds: rounded(durationSeconds - random.between(5, 35), 1),
    averageSpeedMps: rounded(plan.distanceM / durationSeconds, 3),
    averageHeartRate,
    maxHeartRate: averageHeartRate + rounded(random.between(12, 22)),
    calories: rounded(
      (plan.distanceM / METRES_PER_KILOMETRE) * KILOCALORIES_PER_RUN_KILOMETRE,
    ),
    elevationGainM: rounded(random.between(10, 60)),
  };
  const startLocal = localAt(day.date, plan.minuteOfDay);
  const startUtc = instantAt(day.date, plan.minuteOfDay);
  return {
    activityId,
    activityUuid: null,
    typeKey: "running",
    name: plan.name,
    startLocal,
    startUtc,
    ...values,
    rawPayload: {
      preview: true,
      activityId,
      activityName: plan.name,
      activityType: { typeKey: "running" },
      startTimeLocal: startLocal.replace("T", " "),
      startTimeGMT: startUtc.toISOString().slice(0, 19).replace("T", " "),
      distance: values.distanceM,
      duration: values.durationSeconds,
      movingDuration: values.movingDurationSeconds,
      averageSpeed: values.averageSpeedMps,
      averageHR: values.averageHeartRate,
      maxHR: values.maxHeartRate,
      calories: values.calories,
      elevationGain: values.elevationGainM,
    },
  };
}

function previewSleep(
  day: PreviewDay,
  dayBefore: ReplaceDayInput | undefined,
  afterEveningOut: boolean,
  random: SeededRandom,
): GarminSleep {
  const evening = addDays(day.date, -1);
  const bedMinute =
    (afterEveningOut
      ? 24 * MINUTES_PER_HOUR + 30
      : 22 * MINUTES_PER_HOUR + 45) +
    random.integer(0, 6) * 10;
  const asleepMinutes = rounded(
    (afterEveningOut ? 365 : 410) +
      20 * day.progress +
      minutesSleptAfter(dayBefore) +
      random.between(-30, 30),
  );
  const totalSeconds = asleepMinutes * SECONDS_PER_MINUTE;
  const deepSeconds = rounded(totalSeconds * random.between(0.15, 0.22), -1);
  const remSeconds = rounded(totalSeconds * random.between(0.18, 0.25), -1);
  const awakeSeconds = random.integer(3, 12) * 2 * SECONDS_PER_MINUTE;
  const wakeMinute =
    bedMinute + asleepMinutes + awakeSeconds / SECONDS_PER_MINUTE;
  const score = Math.max(
    40,
    Math.min(
      95,
      rounded(
        68 +
          12 * day.progress -
          sleepScoreLostAfter(dayBefore) +
          random.between(-7, 7),
      ),
    ),
  );
  const calendarDate = formatCalendarDate(day.date);
  const id = Number(calendarDate.replaceAll("-", ""));
  return {
    date: day.date,
    garminSleepId: id,
    score,
    totalSeconds,
    deepSeconds,
    lightSeconds: totalSeconds - deepSeconds - remSeconds,
    remSeconds,
    awakeSeconds,
    startUtc: instantAt(evening, bedMinute),
    endUtc: instantAt(evening, wakeMinute),
    startLocal: localAt(evening, bedMinute),
    endLocal: localAt(evening, wakeMinute),
    rawPayload: {
      preview: true,
      id,
      calendarDate,
      sleepTimeSeconds: totalSeconds,
      deepSleepSeconds: deepSeconds,
      lightSleepSeconds: totalSeconds - deepSeconds - remSeconds,
      remSleepSeconds: remSeconds,
      awakeSleepSeconds: awakeSeconds,
      sleepScores: { overall: { value: score } },
    },
  };
}

function stepsOf(
  day: PreviewDay,
  runs: readonly GarminActivity[],
  random: SeededRandom,
): number {
  if (day.daysAgo === HIKE_DAYS_AGO) {
    return HIKE_STEPS;
  }
  if (day.daysAgo === 0) {
    return rounded(random.between(4200, 6800));
  }
  const runMetres = runs.reduce((sum, run) => sum + (run.distanceM ?? 0), 0);
  return rounded(
    random.between(6000, 10_500) +
      1200 * day.progress +
      runMetres * STEPS_PER_RUN_METRE,
  );
}

function previewDailySummary(
  day: PreviewDay,
  runs: readonly GarminActivity[],
  afterEveningOut: boolean,
  random: SeededRandom,
): GarminDailySummary {
  const steps = stepsOf(day, runs, random);
  const restingHeartRate = rounded(
    63 -
      5 * day.progress +
      (afterEveningOut ? 3 : 0) +
      random.between(-1.5, 1.5),
  );
  const bodyBatteryHighest = Math.min(
    100,
    rounded(
      (afterEveningOut ? 58 : 74) + 10 * day.progress + random.between(-8, 8),
    ),
  );
  const runMinutes = rounded(
    runs.reduce((sum, run) => sum + (run.durationSeconds ?? 0), 0) /
      SECONDS_PER_MINUTE,
  );
  const values = {
    steps,
    restingHeartRate,
    minHeartRate: restingHeartRate - random.integer(3, 6),
    maxHeartRate:
      runs.length > 0 ? random.integer(165, 178) : random.integer(110, 135),
    averageStress: Math.max(
      5,
      rounded(
        (afterEveningOut ? 40 : 31) - 6 * day.progress + random.between(-6, 6),
      ),
    ),
    bodyBatteryHighest,
    bodyBatteryLowest: Math.max(5, bodyBatteryHighest - random.integer(45, 68)),
    activeKcal: rounded(
      steps * 0.035 +
        runs.reduce((sum, run) => sum + (run.calories ?? 0), 0) * 0.6,
    ),
    moderateIntensityMinutes: random.integer(5, 35),
    vigorousIntensityMinutes: runMinutes,
  };
  const calendarDate = formatCalendarDate(day.date);
  return {
    date: day.date,
    garminUuid: `preview-${calendarDate}`,
    ...values,
    rawPayload: {
      preview: true,
      calendarDate,
      movement: { steps: { value: values.steps } },
      heartRate: {
        restingValue: values.restingHeartRate,
        minValue: values.minHeartRate,
        maxValue: values.maxHeartRate,
      },
      stress: { avgLevel: values.averageStress },
      bodyBattery: {
        maxValue: values.bodyBatteryHighest,
        minValue: values.bodyBatteryLowest,
      },
      calories: { burnedActive: values.activeKcal },
      intensityMinutes: {
        moderate: values.moderateIntensityMinutes,
        vigorous: values.vigorousIntensityMinutes,
      },
    },
  };
}

export function generatePreviewGarmin(
  today: CalendarDate,
  days: readonly ReplaceDayInput[],
): GarminRecords {
  const random = createSeededRandom(GARMIN_SEED);
  const loggedDays = new Map(days.map((day) => [day.date, day]));
  const eveningsOut = new Set(
    days.filter(wentOutInTheEvening).map((day) => day.date),
  );
  const dailySummaries: GarminDailySummary[] = [];
  const sleeps: GarminSleep[] = [];
  const activities: GarminActivity[] = [];
  for (const day of previewDays(today)) {
    const yesterday = formatCalendarDate(addDays(day.date, -1));
    const afterEveningOut = eveningsOut.has(yesterday);
    const plan = plannedRun(day, random);
    const runs =
      plan === null
        ? []
        : [
            previewRun(
              PREVIEW_ACTIVITY_ID_BASE + activities.length + 1,
              day,
              plan,
              random,
            ),
          ];
    activities.push(...runs);
    sleeps.push(
      previewSleep(day, loggedDays.get(yesterday), afterEveningOut, random),
    );
    dailySummaries.push(
      previewDailySummary(day, runs, afterEveningOut, random),
    );
  }
  return { dailySummaries, sleeps, activities };
}
