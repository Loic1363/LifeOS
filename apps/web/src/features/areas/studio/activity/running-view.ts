import type { GarminActivity, RunningWeek } from "@lifeos/contracts";
import { isoWeekOf, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  areaMarkOf,
  type KeyFigureProps,
  type ListedRun,
  type RoundedBar,
} from "../../../../ui";
import { meanOf } from "../garmin-tabs/garmin-tab-days";
import type { ActivityTabData } from "./activity-tabs";

export const GOAL_SEGMENTS = 5;
export const COMPLETED_WEEKS_AT_GOAL = 11;
export const LEAST_RUNNING_WEEKS = 12;
export const RECENT_RUNS = 10;
export const LATEST_RUNS = 6;
const METRES_PER_KILOMETRE = 1000;
const SECONDS_PER_MINUTE = 60;
const PACE_UNIT = "/km";

export function goalOf(data: ActivityTabData): number | null {
  return data.goalKm === null || data.goalKm <= 0 ? null : data.goalKm;
}

export function kilometresOf(metres: number): number {
  return metres / METRES_PER_KILOMETRE;
}

export function currentWeekOf(data: ActivityTabData): RunningWeek | null {
  const current = isoWeekOf(data.today);
  return data.weeks.find(({ isoWeek }) => isoWeek === current) ?? null;
}

export function completedWeeksOf(
  data: ActivityTabData,
): readonly RunningWeek[] {
  const current = isoWeekOf(data.today);
  return data.weeks.filter(({ isoWeek }) => isoWeek < current);
}

export function isAtGoal(week: RunningWeek, goalKm: number | null): boolean {
  return goalKm !== null && kilometresOf(week.distanceM) >= goalKm;
}

export function weeksAtGoalOf(data: ActivityTabData): {
  readonly count: number;
  readonly of: number;
} {
  const goal = goalOf(data);
  const completed = completedWeeksOf(data).slice(-COMPLETED_WEEKS_AT_GOAL);
  return {
    count: completed.filter((week) => isAtGoal(week, goal)).length,
    of: COMPLETED_WEEKS_AT_GOAL,
  };
}

export function runsNewestFirst(
  runs: readonly GarminActivity[],
): readonly GarminActivity[] {
  return [...runs]
    .filter(({ isRun }) => isRun)
    .sort((left, right) => right.startUtc.localeCompare(left.startUtc));
}

export function averagePaceOf(runs: readonly GarminActivity[]): {
  readonly seconds: number;
  readonly runs: number;
} | null {
  const paced = runs.flatMap((run) =>
    run.paceSecondsPerKm === null ||
    run.distanceM === null ||
    run.distanceM <= 0
      ? []
      : [{ pace: run.paceSecondsPerKm, distance: run.distanceM }],
  );
  const distance = paced.reduce((sum, run) => sum + run.distance, 0);
  if (distance <= 0) {
    return null;
  }
  return {
    seconds:
      paced.reduce((sum, run) => sum + run.pace * run.distance, 0) / distance,
    runs: paced.length,
  };
}

export function paceParts(seconds: number): {
  readonly value: string;
  readonly unit: string;
} {
  const total = Math.round(seconds);
  return {
    value: `${String(Math.floor(total / SECONDS_PER_MINUTE))}:${String(total % SECONDS_PER_MINUTE).padStart(2, "0")}`,
    unit: PACE_UNIT,
  };
}

export interface RunningCounter {
  readonly value: string;
  readonly unit: string;
  readonly goal: number | null;
  readonly segmentsValue: number;
  readonly reading: string;
  readonly lines: readonly string[];
}

export function runningCounterOf(
  data: ActivityTabData,
  wording: Wording,
): RunningCounter {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.running;
  const goal = goalOf(data);
  const kilometres = kilometresOf(currentWeekOf(data)?.distanceM ?? 0);
  const value = formats.kilometresParts(kilometres).value;
  if (goal === null) {
    return {
      value,
      unit: formats.kilometresParts(kilometres).unit,
      goal: null,
      segmentsValue: 0,
      reading: formats.formatKilometres(kilometres),
      lines: [],
    };
  }
  const left = goal - kilometres;
  const atGoal = weeksAtGoalOf(data);
  return {
    value,
    unit: words.ofGoal(formats.formatKilometres(goal)),
    goal,
    segmentsValue: Math.min(kilometres, goal),
    reading: words.segments(
      formats.formatKilometres(kilometres),
      formats.formatKilometres(goal),
    ),
    lines: [
      left > 0 ? words.left(formats.formatKilometres(left)) : words.reached,
      words.weeksAtGoal(atGoal.count, atGoal.of),
    ],
  };
}

export interface RunningWeekBars {
  readonly bars: readonly RoundedBar[];
  readonly scaleTop: number;
  readonly summary: string;
  readonly empty: boolean;
}

export function runningWeekBarsOf(
  data: ActivityTabData,
  wording: Wording,
): RunningWeekBars {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.running;
  const goal = goalOf(data);
  const current = isoWeekOf(data.today);
  const bars = data.weeks.map((week): RoundedBar => {
    const kilometres = kilometresOf(week.distanceM);
    const label = formats.formatWeekNumber(week.isoWeek);
    const inProgress = week.isoWeek === current;
    return {
      key: week.isoWeek,
      title: `${label} · ${formats.formatDayRange(toLocalDate(week.from), toLocalDate(week.to))}`,
      value: kilometres,
      mark: isAtGoal(week, goal) ? areaMarkOf(4) : areaMarkOf(2),
      valueLabel: formats.formatFigure(Math.round(kilometres)),
      label,
      shortLabel: String(
        Number(week.isoWeek.slice(week.isoWeek.indexOf("W") + 1)),
      ),
      strong: inProgress,
      valueText: words.weekValue(
        formats.formatKilometres(kilometres),
        week.runs,
        inProgress,
      ),
      progress: inProgress,
    };
  });
  const distances = data.weeks.map(({ distanceM }) => kilometresOf(distanceM));
  const completed = completedWeeksOf(data).map(({ distanceM }) =>
    kilometresOf(distanceM),
  );
  const average = meanOf(completed);
  return {
    bars,
    scaleTop: Math.max(goal ?? 0, ...distances, 1),
    summary:
      average === null
        ? words.noWeeks
        : words.perWeekSummary(
            completed.length,
            formats.formatKilometres(average),
          ),
    empty: data.weeks.every(({ runs }) => runs === 0),
  };
}

export function runningFiguresOf(
  data: ActivityTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.running;
  const runs = runsNewestFirst(data.runs);
  const month = data.today.slice(0, 7);
  const ofMonth = runs.filter(({ date }) => date.slice(0, 7) === month);
  const monthMetres = ofMonth.reduce(
    (sum, run) => sum + (run.distanceM ?? 0),
    0,
  );
  const pace = averagePaceOf(runs.slice(0, RECENT_RUNS));
  const longest = runs.reduce<GarminActivity | null>(
    (best, run) =>
      run.distanceM !== null &&
      (best === null || run.distanceM > (best.distanceM ?? 0))
        ? run
        : best,
    null,
  );
  const monthName = formats.formatMonthInFull(toLocalDate(data.today));
  const longestMetres = longest?.distanceM ?? null;
  return [
    {
      label: words.thisMonth(monthName),
      value: String(ofMonth.length),
      note: words.monthNote(
        formats.formatKilometres(kilometresOf(monthMetres)),
      ),
    },
    pace === null
      ? { label: words.pace, value: "–", note: words.noRun }
      : {
          label: words.pace,
          ...paceParts(pace.seconds),
          ...(pace.runs < RECENT_RUNS
            ? { note: words.paceNote(pace.runs) }
            : {}),
        },
    longest === null || longestMetres === null
      ? { label: words.longest, value: "–", note: words.noRun }
      : {
          label: words.longest,
          ...formats.kilometresParts(kilometresOf(longestMetres)),
          note: formats.formatDate(toLocalDate(longest.date)),
        },
  ];
}

export function latestRunsOf(
  data: ActivityTabData,
  wording: Wording,
): readonly ListedRun[] {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.running;
  const latest = runsNewestFirst(data.runs).slice(0, LATEST_RUNS);
  const longest = Math.max(0, ...latest.map(({ distanceM }) => distanceM ?? 0));
  return latest.map((run, index): ListedRun => {
    const distanceText =
      run.distanceM === null
        ? "–"
        : formats.formatKilometres(kilometresOf(run.distanceM));
    const paceText =
      run.paceSecondsPerKm === null
        ? "–"
        : formats.formatPace(run.paceSecondsPerKm);
    const heartRateText =
      run.averageHeartRate === null
        ? "–"
        : formats.formatHeartRate(run.averageHeartRate);
    const dateText = formats.formatDate(toLocalDate(run.date));
    return {
      key: String(run.activityId),
      dateText,
      share:
        longest <= 0 || run.distanceM === null ? 0 : run.distanceM / longest,
      distanceText,
      paceText,
      heartRateText,
      strong: index === 0,
      title: words.runValue(
        dateText,
        distanceText,
        paceText,
        run.averageHeartRate === null ? words.noHeartRate : heartRateText,
      ),
    };
  });
}

export interface RunningScore {
  readonly criterion: KeyFigureProps;
  readonly share: number | null;
  readonly reading: string;
  readonly heartRate: KeyFigureProps;
}

export function runningScoreOf(
  data: ActivityTabData,
  wording: Wording,
): RunningScore {
  const { formats, messages } = wording;
  const words = messages.studioActivityTabs.running;
  const { criterion } = data;
  const recent = runsNewestFirst(data.runs)
    .slice(0, RECENT_RUNS)
    .flatMap(({ averageHeartRate }) =>
      averageHeartRate === null ? [] : [averageHeartRate],
    );
  const heart = meanOf(recent);
  return {
    criterion:
      criterion === null
        ? { label: words.criterion, value: "–", note: words.noCriterion }
        : {
            label: words.criterion,
            value: String(criterion.points),
            unit: words.ofMaximum(criterion.maximum),
            info: { label: words.criterionInfo, text: words.criterionText },
          },
    share:
      criterion === null || criterion.maximum <= 0
        ? null
        : criterion.points / criterion.maximum,
    reading:
      criterion === null
        ? words.noCriterion
        : words.criterionReading(criterion.points, criterion.maximum),
    heartRate:
      heart === null
        ? { label: words.heartRate, value: "–", note: words.noHeart }
        : {
            label: words.heartRate,
            ...formats.heartRateParts(heart),
            note: words.heartRateNote(recent.length),
          },
  };
}
