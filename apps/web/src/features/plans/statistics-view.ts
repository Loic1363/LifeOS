import type {
  PlanStatisticsEntry,
  PlanStatisticsResponse,
  PlanWeekOutcomes,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  PLAN_CATEGORY_LABELS,
  PLAN_WEEKDAY_INITIALS,
  formatDate,
  formatPlanAmount,
  formatPlanOutcomes,
  formatPlanProgress,
  formatPlanRhythm,
  formatPlanShare,
  formatPlansKept,
  formatPlanWeekday,
} from "../../style";
import type {
  ChartBar,
  ChartLegendItem,
  ChartLimit,
  KpiStripItem,
  MarkerArea,
} from "../../ui";
import { PLAN_TONES } from "./occurrence-view";

export const STATISTICS_WEEKS_OPTIONS = [
  { value: "4", label: "4 weeks" },
  { value: "12", label: "12 weeks" },
  { value: "26", label: "26 weeks" },
  { value: "52", label: "52 weeks" },
] as const;

export const NOTHING_SETTLED =
  "Nothing was done, declined or missed over these weeks yet.";

export const OUTCOME_LEGEND: readonly ChartLegendItem[] = [
  { label: "Done", tone: "strongest" },
  { label: "Declined", tone: "soft" },
  { label: "Missed", tone: "softest" },
];

function settledOf(counts: {
  readonly done: number;
  readonly declined: number;
  readonly missed: number;
}): number {
  return counts.done + counts.declined + counts.missed;
}

export function isEmptyStatistics(statistics: PlanStatisticsResponse): boolean {
  return settledOf(statistics.overall.counts) === 0;
}

export function overallKpis(
  statistics: PlanStatisticsResponse,
): readonly KpiStripItem[] {
  const { counts, rates, bestStreak, bestWeekday } = statistics.overall;
  return [
    {
      label: "Success rate",
      value: formatPlanShare(rates.success),
      secondary: formatPlansKept(counts.done, settledOf(counts)),
    },
    {
      label: "Declined",
      value: formatPlanShare(rates.declined),
      secondary: `${String(counts.declined)} skipped honestly`,
    },
    {
      label: "Missed",
      value: formatPlanShare(rates.missed),
      secondary: `${String(counts.missed)} passed with no action`,
    },
    {
      label: "Best streak",
      value: String(bestStreak),
      unit: "in a row",
      secondary: `${String(counts.postponed)} postponed`,
    },
    {
      label: "Kept best on",
      value: bestWeekday === null ? "–" : formatPlanWeekday(bestWeekday),
      secondary: "of the routines on fixed days",
    },
  ];
}

function weekLabel(week: PlanWeekOutcomes): string {
  return formatDate(toLocalDate(week.weekStart)).split(" ").slice(1).join(" ");
}

export function weeklyBars(
  statistics: PlanStatisticsResponse,
): readonly ChartBar[] {
  return statistics.overall.weeks.map((week) => ({
    key: week.weekStart,
    label: weekLabel(week),
    title: `Week of ${formatDate(toLocalDate(week.weekStart))}`,
    value: settledOf(week),
    valueText: formatPlanOutcomes(week),
    segments: [
      { key: "done", value: week.done, tone: "strongest" },
      { key: "declined", value: week.declined, tone: "soft" },
      { key: "missed", value: week.missed, tone: "softest" },
    ],
  }));
}

export function weeklySummary(statistics: PlanStatisticsResponse): string {
  const { counts } = statistics.overall;
  return `${formatPlansKept(counts.done, settledOf(counts))} over ${String(statistics.weeks)} weeks`;
}

export function weekdayBars(
  statistics: PlanStatisticsResponse,
): readonly ChartBar[] {
  return statistics.overall.weekdays.map((day) => ({
    key: String(day.weekday),
    label: PLAN_WEEKDAY_INITIALS[day.weekday - 1] ?? "",
    title: formatPlanWeekday(day.weekday),
    value: day.settled,
    valueText:
      day.settled === 0
        ? "Nothing planned"
        : formatPlansKept(day.done, day.settled),
    segments: [
      { key: "kept", value: day.done, tone: "strongest" },
      { key: "not-kept", value: day.settled - day.done, tone: "softest" },
    ],
  }));
}

export function weekdaySummary(statistics: PlanStatisticsResponse): string {
  const { bestWeekday } = statistics.overall;
  return bestWeekday === null
    ? "No routine on fixed days was settled yet"
    : `Kept best on ${formatPlanWeekday(bestWeekday)}`;
}

export const WEEKDAY_LEGEND: readonly ChartLegendItem[] = [
  { label: "Kept", tone: "strongest" },
  { label: "Not kept", tone: "softest" },
];

export interface GoalChartView {
  readonly key: number;
  readonly title: string;
  readonly summary: string;
  readonly note: string;
  readonly bars: readonly ChartBar[];
  readonly limit: ChartLimit;
}

function periodNounOf(period: "week" | "month", everyWeeks: number): string {
  if (period === "month") {
    return "month";
  }
  return everyWeeks === 1 ? "week" : "period";
}

export function goalCharts(
  statistics: PlanStatisticsResponse,
): readonly GoalChartView[] {
  return statistics.plans.flatMap((entry) => {
    const { rhythm } = entry;
    if (rhythm.kind !== "frequency" || entry.periods.length === 0) {
      return [];
    }
    const periodNoun = periodNounOf(rhythm.period, rhythm.everyWeeks);
    const reached = entry.periods.filter(
      (period) => period.state === "done",
    ).length;
    const ended = entry.periods.filter(
      (period) => period.state !== "planned",
    ).length;
    const goal = `Goal ${formatPlanAmount(rhythm.amount, rhythm.unit)}`;
    const summary = `Reached in ${String(reached)} of ${String(ended)} ${periodNoun}${ended === 1 ? "" : "s"}`;
    return [
      {
        key: entry.id,
        title: `${entry.name}${entry.status === "archived" ? " (deleted)" : ""}`,
        summary,
        note: summary,
        bars: entry.periods.map((period) => ({
          key: period.periodEnd,
          label: formatDate(toLocalDate(period.periodEnd))
            .split(" ")
            .slice(1)
            .join(" "),
          title: `${periodNoun.charAt(0).toUpperCase()}${periodNoun.slice(1)} ending ${formatDate(toLocalDate(period.periodEnd))}`,
          value: period.amount,
          valueText: formatPlanProgress(
            period.amount,
            period.target,
            rhythm.unit,
          ),
        })),
        limit: { value: rhythm.amount, label: goal },
      },
    ];
  });
}

export interface StatisticsRow {
  readonly id: number;
  readonly name: string;
  readonly tone: MarkerArea;
  readonly category: string;
  readonly rule: string;
  readonly archived: boolean;
  readonly success: string;
  readonly declined: string;
  readonly missed: string;
  readonly settled: string;
  readonly streak: string;
}

export function statisticsRow(entry: PlanStatisticsEntry): StatisticsRow {
  return {
    id: entry.id,
    name: entry.name,
    tone: PLAN_TONES[entry.category],
    category: PLAN_CATEGORY_LABELS[entry.category],
    rule: formatPlanRhythm(entry.rhythm),
    archived: entry.status === "archived",
    success: formatPlanShare(entry.rates.success),
    declined: formatPlanShare(entry.rates.declined),
    missed: formatPlanShare(entry.rates.missed),
    settled: String(settledOf(entry.counts)),
    streak: `${String(entry.streak.current)} now · ${String(entry.streak.best)} best`,
  };
}
