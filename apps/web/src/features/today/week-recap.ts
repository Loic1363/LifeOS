import {
  KCAL_PER_KG_BODY_WEIGHT,
  type CalendarDateText,
  type GoalsResponse,
  type RunningWeek,
  type WeekComparison,
  type WeekProgressResponse,
  type WeightPlanResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatBodyWeightEquivalent,
  formatDistance,
  formatDrinks,
  formatKilocalories,
  formatKilometres,
  formatWeekName,
  formatWeekdaySpan,
  formatWeightToGo,
  kilometresParts,
  weightJourneyParts,
} from "../../style";
import type { ChartBar, ChartLimit, ProgressBarProps } from "../../ui";
import { runningLimit, runningWeekBar } from "../areas/activity-view";
import {
  alcoholFreeDaysText,
  isCurrentWeek,
  NO_VALUE,
  weekPhrase,
} from "./day-kpis";

export const RUNNING_CHART_WEEKS = 12;

export interface WeekRecapSources {
  readonly week: WeekProgressResponse | undefined;
  readonly plan: WeightPlanResponse | undefined;
  readonly goals: GoalsResponse | undefined;
  readonly runningWeeks?: readonly RunningWeek[] | undefined;
  readonly today?: CalendarDateText | undefined;
}

export interface RunningChart {
  readonly title: string;
  readonly summary: string;
  readonly bars: readonly ChartBar[];
  readonly limit?: ChartLimit;
  readonly note?: string;
  readonly emptyMessage: string;
}

export interface WeekRecap {
  readonly title: string;
  readonly span: string | null;
  readonly bars: readonly ProgressBarProps[];
  readonly chart: RunningChart;
}

const TENTHS = 10;
const METRES_PER_KILOMETRE = 1000;

function roundedTo(value: number, scale: number): number {
  return Math.round(value * scale) / scale;
}

export const THIS_WEEK = "This week";

export function elapsedSpan(comparison: WeekComparison): string {
  return formatWeekdaySpan(
    toLocalDate(comparison.from),
    toLocalDate(comparison.to),
  );
}

export function recapTitle(
  week: WeekProgressResponse | undefined,
  today: CalendarDateText | undefined,
): string {
  return week === undefined || isCurrentWeek(week, today)
    ? THIS_WEEK
    : formatWeekName(week.isoWeek);
}

function periodOf(
  week: WeekProgressResponse | undefined,
  today: CalendarDateText | undefined,
): string {
  return week === undefined ? "this week" : weekPhrase(week, today);
}

export function journeyBar(
  plan: WeightPlanResponse | undefined,
): ProgressBarProps {
  const label = "Weight journey";
  if (plan === undefined) {
    return { label, value: NO_VALUE, fraction: null };
  }
  const { startWeightKg, latestWeightKg, targetWeightKg } = plan.journey;
  if (startWeightKg === null || latestWeightKg === null) {
    return {
      label,
      value: NO_VALUE,
      fraction: null,
      detail: "No weight logged",
    };
  }
  if (targetWeightKg === null) {
    return {
      label,
      value: NO_VALUE,
      fraction: null,
      detail: "No target weight",
    };
  }
  const losing = targetWeightKg <= startWeightKg;
  const totalKg = roundedTo(Math.abs(startWeightKg - targetWeightKg), TENTHS);
  const movedKg = Math.max(
    0,
    roundedTo(
      losing ? startWeightKg - latestWeightKg : latestWeightKg - startWeightKg,
      TENTHS,
    ),
  );
  const toGoKg = roundedTo(Math.max(0, totalKg - movedKg), TENTHS);
  return {
    label,
    ...weightJourneyParts(movedKg, totalKg, losing ? "lost" : "gained"),
    fraction: totalKg === 0 ? 1 : movedKg / totalKg,
    detail: toGoKg === 0 ? "Target reached" : formatWeightToGo(toGoKg),
  };
}

export function alcoholBar(
  week: WeekProgressResponse | undefined,
  today?: CalendarDateText,
): ProgressBarProps {
  const label = `Alcohol ${periodOf(week, today)}`;
  if (week === undefined) {
    return { label, value: NO_VALUE, fraction: null };
  }
  const { drinks, alcoholFreeDays } = week.comparison.current;
  const limit = week.alcohol.limitDrinks;
  const detail = alcoholFreeDaysText(
    alcoholFreeDays,
    week.alcohol.alcoholFreeDaysTarget,
  );
  if (limit === null) {
    return { label, value: formatDrinks(drinks), fraction: null, detail };
  }
  return {
    label,
    value: String(drinks),
    valueRest: `of ${String(limit)} max`,
    valueTone: drinks > limit ? "negative" : "default",
    fraction: limit === 0 ? Math.sign(drinks) : drinks / limit,
    detail,
  };
}

function runsText(runs: number): string {
  if (runs === 0) {
    return "No run yet";
  }
  return runs === 1 ? "1 run" : `${String(runs)} runs`;
}

export function runningBar(
  running: RunningWeek | undefined,
  goals: GoalsResponse | undefined,
  period = "this week",
): ProgressBarProps {
  const label = `Running ${period}`;
  if (running === undefined || goals === undefined) {
    return { label, value: NO_VALUE, fraction: null };
  }
  const kilometres = roundedTo(
    running.distanceM / METRES_PER_KILOMETRE,
    TENTHS,
  );
  const goalKm = goals.weeklyRunningKm;
  const detail = runsText(running.runs);
  if (goalKm === null) {
    return {
      label,
      value: formatKilometres(kilometres),
      fraction: null,
      detail,
    };
  }
  return {
    label,
    value: kilometresParts(kilometres).value,
    valueRest: `of ${formatKilometres(goalKm)}`,
    fraction: goalKm === 0 ? 1 : kilometres / goalKm,
    detail,
  };
}

export const ALCOHOL_ENERGY = "Alcohol energy";

export function energyBar(
  week: WeekProgressResponse | undefined,
  today?: CalendarDateText,
): ProgressBarProps {
  if (week === undefined) {
    return { label: ALCOHOL_ENERGY, value: NO_VALUE, fraction: null };
  }
  const label = isCurrentWeek(week, today)
    ? ALCOHOL_ENERGY
    : `${ALCOHOL_ENERGY} ${weekPhrase(week, today)}`;
  const kcal = week.comparison.current.alcoholicKcal;
  const previousKcal = Math.round(week.comparison.previous.alcoholicKcal);
  return {
    label,
    value: formatKilocalories(kcal),
    fraction: previousKcal > 0 ? kcal / previousKcal : 0,
    detail: formatBodyWeightEquivalent(kcal / KCAL_PER_KG_BODY_WEIGHT),
  };
}

function runningNote(
  weeks: readonly RunningWeek[],
  goalKm: number | null,
): string {
  const total = weeks.reduce((sum, week) => sum + week.distanceM, 0);
  const average = `${formatDistance(total / weeks.length)} a week on average`;
  if (goalKm === null) {
    return `${average} · No weekly goal set`;
  }
  const reached = weeks.filter(
    (week) => week.distanceM >= goalKm * METRES_PER_KILOMETRE,
  ).length;
  return `${average} · goal reached in ${String(reached)} of ${String(weeks.length)} weeks`;
}

export function runningChart(
  weeks: readonly RunningWeek[] | undefined,
  goals: GoalsResponse | undefined,
): RunningChart {
  const title = `Running · ${String(RUNNING_CHART_WEEKS)} weeks`;
  if (weeks === undefined) {
    return {
      title,
      summary: "Loading the running weeks.",
      bars: [],
      emptyMessage: NO_VALUE,
    };
  }
  if (!weeks.some((week) => week.runs > 0)) {
    return {
      title,
      summary: `No run in these ${String(weeks.length)} weeks.`,
      bars: [],
      emptyMessage: `No run in these ${String(weeks.length)} weeks`,
    };
  }
  const goalKm = goals?.weeklyRunningKm ?? null;
  const note = runningNote(weeks, goalKm);
  const limit = runningLimit(goalKm);
  return {
    title,
    summary: `Running distance per week over ${String(weeks.length)} weeks: ${note}.`,
    bars: weeks.map(runningWeekBar),
    ...(limit === undefined ? {} : { limit }),
    note,
    emptyMessage: "Not enough data yet",
  };
}

export function weekRecap(sources: WeekRecapSources): WeekRecap {
  const { week, plan, goals, runningWeeks, today } = sources;
  return {
    title: recapTitle(week, today),
    span: week === undefined ? null : elapsedSpan(week.comparison),
    bars: [
      journeyBar(plan),
      runningBar(runningWeeks?.at(-1), goals, periodOf(week, today)),
      alcoholBar(week, today),
      energyBar(week, today),
    ],
    chart: runningChart(runningWeeks, goals),
  };
}
