import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { isoWeekOf, isoWeekStart } from "../calendar/iso-week.js";
import type { Streak } from "../day/streak.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../garmin/garmin-records.js";
import { activityDate } from "../garmin/running-distance.js";
import { isRun } from "../garmin/runs.js";
import type { Workout } from "../gym/workout.js";
import { roundTo } from "../numbers/rounding.js";
import { isEstimated, type LoggedWeight } from "../weight/logged-weight.js";

export const BEST_SLEEP_NIGHTS = 30;
export const RECORDS_EARLIEST_DATE = unsafeCalendarDate(2000, 1, 1);

export interface LongestRunRecord {
  readonly activityId: number;
  readonly date: CalendarDate;
  readonly distanceM: number;
}

export interface BestSleepRecord {
  readonly date: CalendarDate;
  readonly score: number;
}

export interface LongestStreakRecord {
  readonly days: number;
}

export interface LowestWeightRecord {
  readonly date: CalendarDate;
  readonly weightKg: number;
}

export interface MostStepsRecord {
  readonly date: CalendarDate;
  readonly steps: number;
}

export interface BestRunningWeekRecord {
  readonly date: CalendarDate;
  readonly distanceM: number;
}

export interface MostGymSessionsRecord {
  readonly date: CalendarDate;
  readonly sessions: number;
}

export interface Records {
  readonly longestRun: LongestRunRecord | null;
  readonly bestSleep: BestSleepRecord | null;
  readonly longestStreak: LongestStreakRecord | null;
  readonly lowestWeight: LowestWeightRecord | null;
  readonly mostSteps: MostStepsRecord | null;
  readonly bestRunningWeek: BestRunningWeekRecord | null;
  readonly mostGymSessions: MostGymSessionsRecord | null;
}

export interface NightWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

interface MeasuredRun {
  readonly activity: GarminActivity;
  readonly distanceM: number;
}

function measuredRuns(
  activities: readonly GarminActivity[],
): readonly MeasuredRun[] {
  return activities.flatMap((activity) =>
    isRun(activity.typeKey) &&
    activity.distanceM !== null &&
    activity.distanceM > 0
      ? [{ activity, distanceM: activity.distanceM }]
      : [],
  );
}

function longerOrMoreRecent(best: MeasuredRun, run: MeasuredRun): MeasuredRun {
  if (run.distanceM !== best.distanceM) {
    return run.distanceM > best.distanceM ? run : best;
  }
  return run.activity.startUtc.getTime() >= best.activity.startUtc.getTime()
    ? run
    : best;
}

export function longestRun(
  activities: readonly GarminActivity[],
): LongestRunRecord | null {
  const runs = measuredRuns(activities);
  const [first, ...others] = runs;
  if (first === undefined) {
    return null;
  }
  const best = others.reduce(longerOrMoreRecent, first);
  return {
    activityId: best.activity.activityId,
    date: activityDate(best.activity),
    distanceM: best.distanceM,
  };
}

export function bestSleepWindow(today: CalendarDate): NightWindow {
  return { from: addDays(today, 1 - BEST_SLEEP_NIGHTS), to: today };
}

function betterOrMoreRecent(
  best: BestSleepRecord,
  night: BestSleepRecord,
): BestSleepRecord {
  if (night.score !== best.score) {
    return night.score > best.score ? night : best;
  }
  return compareCalendarDates(night.date, best.date) >= 0 ? night : best;
}

export function bestSleep(
  sleeps: readonly GarminSleep[],
  today: CalendarDate,
): BestSleepRecord | null {
  const window = bestSleepWindow(today);
  const nights = sleeps.flatMap((sleep) =>
    sleep.score !== null &&
    compareCalendarDates(sleep.date, window.from) >= 0 &&
    compareCalendarDates(sleep.date, window.to) <= 0
      ? [{ date: sleep.date, score: sleep.score }]
      : [],
  );
  const [first, ...others] = nights;
  return first === undefined ? null : others.reduce(betterOrMoreRecent, first);
}

export function longestStreak(streak: Streak): LongestStreakRecord | null {
  return streak.longest > 0 ? { days: streak.longest } : null;
}

type RecordDirection = "highest" | "lowest";

interface DatedAmount {
  readonly date: CalendarDate;
  readonly amount: number;
}

const WEEK_DISTANCE_DECIMALS = 1;

function bestDated(
  candidates: readonly DatedAmount[],
  direction: RecordDirection,
): DatedAmount | null {
  const [first, ...others] = candidates;
  if (first === undefined) {
    return null;
  }
  return others.reduce((best, candidate) => {
    if (candidate.amount !== best.amount) {
      const higher = candidate.amount > best.amount;
      return higher === (direction === "highest") ? candidate : best;
    }
    return compareCalendarDates(candidate.date, best.date) >= 0
      ? candidate
      : best;
  }, first);
}

function weeklyTotals(entries: readonly DatedAmount[]): readonly DatedAmount[] {
  const weeks = new Map<string, DatedAmount>();
  for (const entry of entries) {
    const key = formatCalendarDate(isoWeekStart(isoWeekOf(entry.date)));
    const week = weeks.get(key);
    weeks.set(
      key,
      week === undefined
        ? entry
        : {
            date:
              compareCalendarDates(entry.date, week.date) > 0
                ? entry.date
                : week.date,
            amount: week.amount + entry.amount,
          },
    );
  }
  return [...weeks.values()];
}

export function lowestWeight(
  weights: readonly LoggedWeight[],
): LowestWeightRecord | null {
  const best = bestDated(
    weights.flatMap((weight) =>
      isEstimated(weight)
        ? []
        : [{ date: weight.date, amount: weight.weightKg }],
    ),
    "lowest",
  );
  return best === null ? null : { date: best.date, weightKg: best.amount };
}

export function mostSteps(
  summaries: readonly GarminDailySummary[],
): MostStepsRecord | null {
  const best = bestDated(
    summaries.flatMap((summary) =>
      summary.steps !== null && summary.steps > 0
        ? [{ date: summary.date, amount: summary.steps }]
        : [],
    ),
    "highest",
  );
  return best === null ? null : { date: best.date, steps: best.amount };
}

export function bestRunningWeek(
  activities: readonly GarminActivity[],
): BestRunningWeekRecord | null {
  const best = bestDated(
    weeklyTotals(
      measuredRuns(activities).map((run) => ({
        date: activityDate(run.activity),
        amount: run.distanceM,
      })),
    ),
    "highest",
  );
  return best === null
    ? null
    : {
        date: best.date,
        distanceM: roundTo(best.amount, WEEK_DISTANCE_DECIMALS),
      };
}

export function mostGymSessions(
  workouts: readonly Workout[],
): MostGymSessionsRecord | null {
  const best = bestDated(
    weeklyTotals(workouts.map((workout) => ({ date: workout.day, amount: 1 }))),
    "highest",
  );
  return best === null ? null : { date: best.date, sessions: best.amount };
}
