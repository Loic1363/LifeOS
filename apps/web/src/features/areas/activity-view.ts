import {
  CHART_WINDOWS,
  type GarminActivity,
  type GarminDay,
  type GoalsResponse,
  type RunningWeek,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  englishWording,
  formatDate,
  formatDistance,
  formatDuration,
  formatHeartRate,
  formatKilometres,
  formatPace,
  formatSteps,
  type Wording,
} from "../../style";
import type { ChartBar, ChartLimit, RecordListItem } from "../../ui";
import { NO_VALUE } from "../today/day-kpis";
import {
  averageOf,
  garminDayBar,
  lastDays,
  periodOfDays,
  presentValues,
} from "./garmin-view";

export const STEPS_DAYS = CHART_WINDOWS.stepsDays;
export const RUNNING_WEEKS = CHART_WINDOWS.runningWeeks;
export const RECENT_RUNS = 10;

const METRES_PER_KILOMETRE = 1000;

export interface ActivitySources {
  readonly days: readonly GarminDay[];
  readonly weeks: readonly RunningWeek[];
  readonly runs: readonly GarminActivity[];
  readonly goals: GoalsResponse | undefined;
}

export interface ActivityView {
  readonly hasData: boolean;
  readonly steps: readonly ChartBar[];
  readonly stepsSummary: string;
  readonly running: readonly ChartBar[];
  readonly runningLimit?: ChartLimit;
  readonly runningSummary: string;
  readonly recentRuns: readonly RecordListItem[];
}

export function runningWeekBar(week: RunningWeek, wording: Wording): ChartBar {
  const { formatDayRange, formatDistance, formatWeekNumber } = wording.formats;
  const words = wording.messages.today.week;
  return {
    key: week.isoWeek,
    label: formatWeekNumber(week.isoWeek),
    title: `${formatWeekNumber(week.isoWeek)} · ${formatDayRange(toLocalDate(week.from), toLocalDate(week.to))}`,
    value: week.distanceM,
    valueText: `${formatDistance(week.distanceM)} · ${words.runCount(week.runs)}`,
  };
}

export function runningLimit(
  goalKm: number | null,
  wording: Wording,
): ChartLimit | undefined {
  const { formatKilometres } = wording.formats;
  const words = wording.messages.today.week;
  return goalKm === null
    ? undefined
    : {
        value: goalKm * METRES_PER_KILOMETRE,
        label: words.goal(formatKilometres(goalKm)),
      };
}

function stepsSummary(days: readonly GarminDay[]): string {
  const average = averageOf(presentValues(days, (day) => day.steps));
  return average === null
    ? `${periodOfDays(days)}: no steps.`
    : `${periodOfDays(days)}: on average ${formatSteps(Math.round(average))} a day.`;
}

function runningSummary(
  weeks: readonly RunningWeek[],
  goalKm: number | null,
): string {
  const distances = weeks.map((week) => week.distanceM);
  const average = averageOf(distances) ?? 0;
  const latest = weeks.at(-1);
  return [
    `${String(weeks.length)} weeks: on average ${formatDistance(average)} of running a week.`,
    ...(latest === undefined
      ? []
      : [`This week ${formatDistance(latest.distanceM)}.`]),
    goalKm === null
      ? "No weekly running goal is set."
      : `The weekly goal is ${formatKilometres(goalKm)}; ${String(distances.filter((distance) => distance >= goalKm * METRES_PER_KILOMETRE).length)} of these weeks reached it.`,
  ].join(" ");
}

export function runRecord(run: GarminActivity): RecordListItem {
  const distance =
    run.distanceM === null ? NO_VALUE : formatDistance(run.distanceM);
  const duration =
    run.durationSeconds === null
      ? NO_VALUE
      : formatDuration(run.durationSeconds);
  const pace =
    run.paceSecondsPerKm === null ? NO_VALUE : formatPace(run.paceSecondsPerKm);
  const heartRate =
    run.averageHeartRate === null
      ? "no heart rate"
      : formatHeartRate(run.averageHeartRate);
  return {
    key: String(run.activityId),
    lead: formatDate(toLocalDate(run.date)),
    title: `${distance} · ${duration}`,
    detail: `${pace} · ${heartRate}`,
  };
}

export function activityView({
  days,
  weeks,
  runs,
  goals,
}: ActivitySources): ActivityView {
  const recentDays = lastDays(days, STEPS_DAYS);
  const goalKm = goals?.weeklyRunningKm ?? null;
  const limit = runningLimit(goalKm, englishWording);
  return {
    hasData:
      recentDays.some((day) => day.steps !== null) ||
      weeks.some((week) => week.runs > 0) ||
      runs.length > 0,
    steps: recentDays.map((day) =>
      day.steps === null
        ? garminDayBar(day, 0, "No steps recorded")
        : garminDayBar(day, day.steps, formatSteps(day.steps)),
    ),
    stepsSummary: stepsSummary(recentDays),
    running: weeks.map((week) => runningWeekBar(week, englishWording)),
    ...(limit === undefined ? {} : { runningLimit: limit }),
    runningSummary: runningSummary(weeks, goalKm),
    recentRuns: [...runs]
      .sort((left, right) => right.startUtc.localeCompare(left.startUtc))
      .slice(0, RECENT_RUNS)
      .map(runRecord),
  };
}
