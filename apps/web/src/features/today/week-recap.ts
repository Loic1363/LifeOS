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
import type { Wording } from "../../style";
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

export function elapsedSpan(
  comparison: WeekComparison,
  wording: Wording,
): string {
  const { formatWeekdaySpan } = wording.formats;
  return formatWeekdaySpan(
    toLocalDate(comparison.from),
    toLocalDate(comparison.to),
  );
}

export function recapTitle(
  week: WeekProgressResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): string {
  const { formatWeekName } = wording.formats;
  const words = wording.messages.today.week;
  return week === undefined || isCurrentWeek(week, today)
    ? words.thisWeek
    : formatWeekName(week.isoWeek);
}

function periodOf(
  week: WeekProgressResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): string {
  return week === undefined
    ? wording.messages.today.kpis.thisWeek
    : weekPhrase(week, today, wording);
}

export function journeyBar(
  plan: WeightPlanResponse | undefined,
  wording: Wording,
): ProgressBarProps {
  const { formatWeightToGo, weightJourneyParts } = wording.formats;
  const words = wording.messages.today.week;
  const label = words.journey;
  if (plan === undefined) {
    return { label, value: NO_VALUE, fraction: null };
  }
  const { startWeightKg, latestWeightKg, targetWeightKg } = plan.journey;
  if (startWeightKg === null || latestWeightKg === null) {
    return {
      label,
      value: NO_VALUE,
      fraction: null,
      detail: words.noWeight,
    };
  }
  if (targetWeightKg === null) {
    return {
      label,
      value: NO_VALUE,
      fraction: null,
      detail: words.noTarget,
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
    detail: toGoKg === 0 ? words.targetReached : formatWeightToGo(toGoKg),
  };
}

export function alcoholBar(
  week: WeekProgressResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): ProgressBarProps {
  const { formatDrinks } = wording.formats;
  const words = wording.messages.today.week;
  const label = wording.messages.today.kpis.alcohol(
    periodOf(week, today, wording),
  );
  if (week === undefined) {
    return { label, value: NO_VALUE, fraction: null };
  }
  const { drinks, alcoholFreeDays } = week.comparison.current;
  const limit = week.alcohol.limitDrinks;
  const detail = alcoholFreeDaysText(
    alcoholFreeDays,
    week.alcohol.alcoholFreeDaysTarget,
    wording,
  );
  if (limit === null) {
    return { label, value: formatDrinks(drinks), fraction: null, detail };
  }
  return {
    label,
    value: String(drinks),
    valueRest: words.ofMax(limit),
    valueTone: drinks > limit ? "negative" : "default",
    fraction: limit === 0 ? Math.sign(drinks) : drinks / limit,
    detail,
  };
}

export function runningBar(
  running: RunningWeek | undefined,
  goals: GoalsResponse | undefined,
  period: string,
  wording: Wording,
): ProgressBarProps {
  const { formatKilometres, kilometresParts } = wording.formats;
  const words = wording.messages.today.week;
  const label = words.running(period);
  if (running === undefined || goals === undefined) {
    return { label, value: NO_VALUE, fraction: null };
  }
  const kilometres = roundedTo(
    running.distanceM / METRES_PER_KILOMETRE,
    TENTHS,
  );
  const goalKm = goals.weeklyRunningKm;
  const detail = words.runs(running.runs);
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
    valueRest: words.of(formatKilometres(goalKm)),
    fraction: goalKm === 0 ? 1 : kilometres / goalKm,
    detail,
  };
}

export function energyBar(
  week: WeekProgressResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): ProgressBarProps {
  const { formatBodyWeightEquivalent, formatKilocalories } = wording.formats;
  const words = wording.messages.today.week;
  if (week === undefined) {
    return { label: words.alcoholEnergy, value: NO_VALUE, fraction: null };
  }
  const label = isCurrentWeek(week, today)
    ? words.alcoholEnergy
    : words.alcoholEnergyIn(weekPhrase(week, today, wording));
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
  wording: Wording,
): string {
  const { formatDistance } = wording.formats;
  const words = wording.messages.today.week;
  const total = weeks.reduce((sum, week) => sum + week.distanceM, 0);
  const average = words.averageDistance(formatDistance(total / weeks.length));
  if (goalKm === null) {
    return `${average} · ${words.noGoal}`;
  }
  const reached = weeks.filter(
    (week) => week.distanceM >= goalKm * METRES_PER_KILOMETRE,
  ).length;
  return `${average} · ${words.goalReached(reached, weeks.length)}`;
}

export function runningChart(
  weeks: readonly RunningWeek[] | undefined,
  goals: GoalsResponse | undefined,
  wording: Wording,
): RunningChart {
  const words = wording.messages.today.week;
  const title = words.chartTitle(RUNNING_CHART_WEEKS);
  if (weeks === undefined) {
    return {
      title,
      summary: words.chartLoading,
      bars: [],
      emptyMessage: NO_VALUE,
    };
  }
  if (!weeks.some((week) => week.runs > 0)) {
    return {
      title,
      summary: `${words.noRunIn(weeks.length)}.`,
      bars: [],
      emptyMessage: words.noRunIn(weeks.length),
    };
  }
  const goalKm = goals?.weeklyRunningKm ?? null;
  const note = runningNote(weeks, goalKm, wording);
  const limit = runningLimit(goalKm, wording);
  return {
    title,
    summary: words.chartSummary(weeks.length, note),
    bars: weeks.map((week) => runningWeekBar(week, wording)),
    ...(limit === undefined ? {} : { limit }),
    note,
    emptyMessage: wording.messages.charts.notEnoughData,
  };
}

export function weekRecap(
  sources: WeekRecapSources,
  wording: Wording,
): WeekRecap {
  const { week, plan, goals, runningWeeks, today } = sources;
  return {
    title: recapTitle(week, today, wording),
    span: week === undefined ? null : elapsedSpan(week.comparison, wording),
    bars: [
      journeyBar(plan, wording),
      runningBar(
        runningWeeks?.at(-1),
        goals,
        periodOf(week, today, wording),
        wording,
      ),
      alcoholBar(week, today, wording),
      energyBar(week, today, wording),
    ],
    chart: runningChart(runningWeeks, goals, wording),
  };
}
