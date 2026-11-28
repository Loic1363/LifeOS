import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";
import { instantOfLocalTime } from "../../domain/calendar/local-day.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminRecords,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import {
  type LocalDateTime,
  localDateTimeOf,
} from "../../domain/garmin/local-date-time.js";
import type { ReplaceDayInput } from "../day-log/replace-day.js";
import { isDemoEvening } from "./demo-outing.js";
import type { DemoDay, DemoTimeline } from "./demo-timeline.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../domain/numbers/seeded-random.js";

export const DEMO_GARMIN_SEED = 20260416;
export const DEMO_ACTIVITY_ID_BASE = 900_000_000;
export const LONG_RUN_TARGET_M = 10_000;

const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const METRES_PER_KILOMETRE = 1000;
const TUESDAY = 2;
const THURSDAY = 4;
const FRIDAY = 5;
const SUNDAY = 7;
const FOURTH_RUN_CHANCE = 0.5;
const EARLY_SECOND_RUN_CHANCE = 0.6;
const STEPS_PER_RUN_METRE = 1.35;
const KILOCALORIES_PER_RUN_KILOMETRE = 72;
const LONG_RUN_RAMP_SHARE = 0.75;

interface Phase {
  readonly progress: number;
  readonly fast: boolean;
  readonly fastProgress: number;
}

interface PlannedRun {
  readonly distanceM: number;
  readonly minuteOfDay: number;
  readonly name: string;
}

function phaseOf(day: DemoDay, timeline: DemoTimeline): Phase {
  const fast = day.index >= timeline.fastPhaseStartIndex;
  return {
    progress: day.index / timeline.lastIndex,
    fast,
    fastProgress: fast
      ? (day.index - timeline.fastPhaseStartIndex) /
        (timeline.lastIndex - timeline.fastPhaseStartIndex)
      : 0,
  };
}

function rounded(value: number, decimals = 0): number {
  const scale = 10 ** decimals;
  return Math.round(value * scale) / scale;
}

function longRunM(phase: Phase, random: SeededRandom): number {
  if (!phase.fast) {
    return rounded(random.between(5500, 7500) + 1000 * phase.progress, -1);
  }
  const ramp = Math.min(1, phase.fastProgress / LONG_RUN_RAMP_SHARE);
  const planned = 8000 + 2400 * ramp;
  return Math.min(
    LONG_RUN_TARGET_M,
    rounded(planned + random.between(-200, 200), -1),
  );
}

function plannedRun(
  date: CalendarDate,
  phase: Phase,
  random: SeededRandom,
): PlannedRun | null {
  const weekday = isoWeekday(date);
  const evening = (distanceM: number): PlannedRun => ({
    distanceM,
    minuteOfDay: random.integer(18 * 4, 19 * 4) * 15,
    name: "Evening run",
  });
  if (weekday === SUNDAY) {
    return {
      distanceM: longRunM(phase, random),
      minuteOfDay: random.integer(9 * 4, 10 * 4) * 15,
      name: "Long run",
    };
  }
  if (weekday === TUESDAY) {
    return evening(rounded(random.between(4500, 6500), -1));
  }
  if (weekday === THURSDAY) {
    const chance = phase.fast ? 1 : EARLY_SECOND_RUN_CHANCE;
    return random.chance(chance)
      ? evening(rounded(random.between(5000, 7000), -1))
      : null;
  }
  if (weekday === FRIDAY && phase.fast && random.chance(FOURTH_RUN_CHANCE)) {
    return evening(rounded(random.between(4000, 5000), -1));
  }
  return null;
}

function paceSecondsPerKm(phase: Phase, random: SeededRandom): number {
  const base = phase.fast
    ? 340 - 18 * phase.fastProgress
    : 400 - 55 * phase.progress;
  return base + random.between(-8, 8);
}

function demoRun(
  id: number,
  date: CalendarDate,
  plan: PlannedRun,
  phase: Phase,
  random: SeededRandom,
): GarminActivity {
  const pace = paceSecondsPerKm(phase, random);
  const durationSeconds = rounded(
    (plan.distanceM / METRES_PER_KILOMETRE) * pace,
    1,
  );
  const movingDurationSeconds = rounded(
    durationSeconds - random.between(5, 40),
    1,
  );
  const averageHeartRate = rounded(random.between(142, 156));
  const startLocal = localDateTimeOf(
    date,
    Math.floor(plan.minuteOfDay / MINUTES_PER_HOUR),
    plan.minuteOfDay % MINUTES_PER_HOUR,
  );
  const startUtc = instantOfLocalTime(date, plan.minuteOfDay);
  const averageSpeedMps = rounded(plan.distanceM / durationSeconds, 3);
  const values = {
    distanceM: plan.distanceM,
    durationSeconds,
    movingDurationSeconds,
    averageSpeedMps,
    averageHeartRate,
    maxHeartRate: averageHeartRate + rounded(random.between(12, 22)),
    calories: rounded(
      (plan.distanceM / METRES_PER_KILOMETRE) * KILOCALORIES_PER_RUN_KILOMETRE,
    ),
    elevationGainM: rounded(random.between(15, 70)),
  };
  return {
    activityId: id,
    activityUuid: null,
    typeKey: "running",
    name: plan.name,
    startLocal,
    startUtc,
    ...values,
    rawPayload: {
      demo: true,
      activityId: id,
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

function wallTimeAfter(
  date: CalendarDate,
  minuteOfDay: number,
): { readonly date: CalendarDate; readonly minute: number } {
  const minutesPerDay = 24 * MINUTES_PER_HOUR;
  const dayShift = Math.floor(minuteOfDay / minutesPerDay);
  return {
    date: addDays(date, dayShift),
    minute: minuteOfDay - dayShift * minutesPerDay,
  };
}

function localAt(date: CalendarDate, minuteOfDay: number): LocalDateTime {
  const wall = wallTimeAfter(date, minuteOfDay);
  return localDateTimeOf(
    wall.date,
    Math.floor(wall.minute / MINUTES_PER_HOUR),
    wall.minute % MINUTES_PER_HOUR,
  );
}

function instantAt(date: CalendarDate, minuteOfDay: number): Date {
  const wall = wallTimeAfter(date, minuteOfDay);
  return instantOfLocalTime(wall.date, wall.minute);
}

function demoSleep(
  date: CalendarDate,
  phase: Phase,
  afterEveningOut: boolean,
  random: SeededRandom,
): GarminSleep {
  const evening = addDays(date, -1);
  const bedMinute =
    (afterEveningOut ? 24 * 60 + 60 : 22 * 60 + 45) + random.integer(0, 6) * 10;
  const asleepMinutes = rounded(
    (afterEveningOut ? 360 : 405) +
      15 * phase.progress +
      (phase.fast ? 10 : 0) +
      random.between(-35, 35),
  );
  const totalSeconds = asleepMinutes * SECONDS_PER_MINUTE;
  const deepSeconds = rounded(totalSeconds * random.between(0.15, 0.22), -1);
  const remSeconds = rounded(totalSeconds * random.between(0.18, 0.25), -1);
  const lightSeconds = totalSeconds - deepSeconds - remSeconds;
  const awakeSeconds = random.integer(3, 12) * 2 * SECONDS_PER_MINUTE;
  const wakeMinute =
    bedMinute + asleepMinutes + awakeSeconds / SECONDS_PER_MINUTE;
  const score = Math.max(
    35,
    Math.min(
      96,
      rounded(
        66 +
          12 * phase.progress +
          (phase.fast ? 4 : 0) -
          (afterEveningOut ? 14 : 0) +
          random.between(-7, 7),
      ),
    ),
  );
  const id = Number(formatCalendarDate(date).replaceAll("-", ""));
  return {
    date,
    garminSleepId: id,
    score,
    totalSeconds,
    deepSeconds,
    lightSeconds,
    remSeconds,
    awakeSeconds,
    startUtc: instantAt(evening, bedMinute),
    endUtc: instantAt(evening, wakeMinute),
    startLocal: localAt(evening, bedMinute),
    endLocal: localAt(evening, wakeMinute),
    rawPayload: {
      demo: true,
      id,
      calendarDate: formatCalendarDate(date),
      sleepTimeSeconds: totalSeconds,
      deepSleepSeconds: deepSeconds,
      lightSleepSeconds: lightSeconds,
      remSleepSeconds: remSeconds,
      awakeSleepSeconds: awakeSeconds,
      sleepScores: { overall: { value: score } },
    },
  };
}

function demoDailySummary(
  date: CalendarDate,
  phase: Phase,
  runs: readonly GarminActivity[],
  afterEveningOut: boolean,
  random: SeededRandom,
): GarminDailySummary {
  const runMetres = runs.reduce((sum, run) => sum + (run.distanceM ?? 0), 0);
  const runMinutes = rounded(
    runs.reduce((sum, run) => sum + (run.durationSeconds ?? 0), 0) /
      SECONDS_PER_MINUTE,
  );
  const steps = rounded(
    random.between(5200, 8800) +
      (phase.fast ? 1500 : 0) +
      runMetres * STEPS_PER_RUN_METRE,
  );
  const restingHeartRate = rounded(
    62 -
      5 * phase.progress -
      3 * phase.fastProgress +
      (afterEveningOut ? 3 : 0) +
      random.between(-1.5, 1.5),
  );
  const bodyBatteryHighest = Math.min(
    100,
    rounded(
      (afterEveningOut ? 58 : 76) + 8 * phase.progress + random.between(-8, 8),
    ),
  );
  const values = {
    steps,
    restingHeartRate,
    minHeartRate: restingHeartRate - random.integer(3, 6),
    maxHeartRate:
      runs.length > 0 ? random.integer(165, 178) : random.integer(112, 138),
    averageStress: Math.max(
      5,
      rounded(
        (afterEveningOut ? 42 : 32) -
          6 * phase.progress +
          random.between(-6, 6),
      ),
    ),
    bodyBatteryHighest,
    bodyBatteryLowest: Math.max(5, bodyBatteryHighest - random.integer(45, 70)),
    activeKcal: rounded(
      steps * 0.035 +
        runs.reduce((sum, run) => sum + (run.calories ?? 0), 0) * 0.6,
    ),
    moderateIntensityMinutes: random.integer(5, 35),
    vigorousIntensityMinutes: runMinutes,
  };
  const calendarDate = formatCalendarDate(date);
  return {
    date,
    garminUuid: `demo-${calendarDate}`,
    ...values,
    rawPayload: {
      demo: true,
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

export function generateDemoGarmin(
  timeline: DemoTimeline,
  days: readonly ReplaceDayInput[],
): GarminRecords {
  const random = createSeededRandom(DEMO_GARMIN_SEED);
  const eveningsOut = new Set(
    days.flatMap((day) => (day.outings.some(isDemoEvening) ? [day.date] : [])),
  );
  const dailySummaries: GarminDailySummary[] = [];
  const sleeps: GarminSleep[] = [];
  const activities: GarminActivity[] = [];

  for (const day of timeline.days) {
    const phase = phaseOf(day, timeline);
    const afterEveningOut = eveningsOut.has(
      formatCalendarDate(addDays(day.date, -1)),
    );
    const plan = plannedRun(day.date, phase, random);
    const runs =
      plan === null
        ? []
        : [
            demoRun(
              DEMO_ACTIVITY_ID_BASE + activities.length + 1,
              day.date,
              plan,
              phase,
              random,
            ),
          ];
    activities.push(...runs);
    sleeps.push(demoSleep(day.date, phase, afterEveningOut, random));
    dailySummaries.push(
      demoDailySummary(day.date, phase, runs, afterEveningOut, random),
    );
  }

  return { dailySummaries, sleeps, activities };
}
