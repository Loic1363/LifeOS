import type {
  CalendarDateText,
  DayResponse,
  GoalsResponse,
  StreakResponse,
  WeekComparison,
  WeekProgressResponse,
} from "@lifeos/contracts";
import { isoWeekOf, type EarlierWeight } from "../../data";
import {
  daysParts,
  drinksParts,
  formatDays,
  formatWeekName,
  formatWeight,
  weightParts,
} from "../../style";
import type {
  DeltaDirection,
  DeltaTrend,
  KpiCardProps,
  KpiDelta,
} from "../../ui";

export const NO_VALUE = "–";
export const NOT_LOGGED = "Not logged";

export interface DayKpiSources {
  readonly day: DayResponse | undefined;
  readonly goals: GoalsResponse | undefined;
  readonly week: WeekProgressResponse | undefined;
  readonly streak: StreakResponse | undefined;
  readonly today?: CalendarDateText | undefined;
}

const HUNDREDTHS = 100;

function roundedTo(value: number, scale: number): number {
  return Math.round(value * scale) / scale;
}

function wantedWeightDirection(
  goals: GoalsResponse | undefined,
  earlierWeightKg: number | null,
): number {
  if (goals === undefined) {
    return 0;
  }
  if (goals.weeklyWeightChangeKg !== null && goals.weeklyWeightChangeKg !== 0) {
    return Math.sign(goals.weeklyWeightChangeKg);
  }
  return goals.targetWeightKg === null || earlierWeightKg === null
    ? 0
    : Math.sign(roundedTo(goals.targetWeightKg - earlierWeightKg, HUNDREDTHS));
}

function trendOf(change: number): DeltaTrend {
  if (change === 0) {
    return "flat";
  }
  return change > 0 ? "up" : "down";
}

function weightDirection(change: number, wanted: number): DeltaDirection {
  if (change === 0 || wanted === 0) {
    return "neutral";
  }
  return Math.sign(change) === wanted ? "positive" : "negative";
}

function weightChangeDelta(
  changeKg: number,
  fromWeightKg: number | null,
  goals: GoalsResponse | undefined,
): KpiDelta {
  const change = roundedTo(changeKg, HUNDREDTHS);
  return {
    direction: weightDirection(
      change,
      wantedWeightDirection(goals, fromWeightKg),
    ),
    trend: trendOf(change),
    label: formatWeight(Math.abs(change)),
  };
}

export function weightDelta(
  weightKg: number,
  earlier: EarlierWeight,
  goals: GoalsResponse | undefined,
): KpiDelta {
  return weightChangeDelta(
    weightKg - earlier.weightKg,
    earlier.weightKg,
    goals,
  );
}

export function weekWeightDelta(
  week: WeekProgressResponse,
  goals: GoalsResponse | undefined,
): KpiDelta | null {
  const changeKg = week.comparison.current.weightChangeKg;
  return changeKg === null
    ? null
    : weightChangeDelta(changeKg, week.weight.startWeightKg, goals);
}

export function weekPhrase(
  week: WeekProgressResponse,
  today: CalendarDateText | undefined,
): string {
  return isCurrentWeek(week, today)
    ? "this week"
    : `in ${formatWeekName(week.isoWeek)}`;
}

export function isCurrentWeek(
  week: WeekProgressResponse,
  today: CalendarDateText | undefined,
): boolean {
  return today === undefined || isoWeekOf(today) === week.isoWeek;
}

export function isWeekOver(
  week: WeekProgressResponse,
  today: CalendarDateText | undefined,
): boolean {
  return week.comparison.complete && !isCurrentWeek(week, today);
}

export function previousWeekName(
  week: WeekProgressResponse,
  today: CalendarDateText | undefined,
): string {
  return isCurrentWeek(week, today)
    ? "last week"
    : formatWeekName(week.comparison.previous.isoWeek);
}

function weekWeightFooter(
  { day, week, goals, today }: DayKpiSources,
  weighed: boolean,
): Pick<KpiCardProps, "delta" | "comparison"> {
  if (day === undefined || week === undefined) {
    return {};
  }
  const delta = weekWeightDelta(week, goals);
  if (delta !== null) {
    return { delta, comparison: weekPhrase(week, today) };
  }
  return weighed ? { comparison: "No earlier weight" } : {};
}

function weightKpi(sources: DayKpiSources): KpiCardProps {
  const label = "Weight";
  const { day } = sources;
  if (day === undefined) {
    return { label, value: NO_VALUE };
  }
  if (day.weightKg === null) {
    return {
      label,
      value: NO_VALUE,
      placeholder: NOT_LOGGED,
      ...weekWeightFooter(sources, false),
    };
  }
  return {
    label,
    ...weightParts(day.weightKg),
    ...weekWeightFooter(sources, true),
  };
}

export function isAlcoholFreeSoFar(comparison: WeekComparison): boolean {
  return comparison.current.loggedDays > 0 && comparison.current.drinks === 0;
}

export type DrinksComparison = Pick<KpiCardProps, "delta" | "comparison">;

export function drinksComparison(
  comparison: WeekComparison,
  previousWeek: string,
  weekOver = false,
): DrinksComparison {
  const { current, previous } = comparison;
  if (isAlcoholFreeSoFar(comparison)) {
    return {
      comparison: weekOver ? "Alcohol-free week" : "Alcohol-free so far",
    };
  }
  if (current.loggedDays === 0 || previous.loggedDays === 0) {
    return {};
  }
  const change = current.drinks - previous.drinks;
  if (change === 0) {
    return { comparison: `Same as ${previousWeek}` };
  }
  return {
    delta:
      change < 0
        ? {
            direction: "positive",
            trend: "down",
            label: `${String(-change)} fewer`,
          }
        : {
            direction: "negative",
            trend: "up",
            label: `${String(change)} more`,
          },
    comparison: `than ${previousWeek}`,
  };
}

export function alcoholFreeDaysText(
  alcoholFreeDays: number,
  target: number | null,
): string {
  const { value, unit } = daysParts(alcoholFreeDays);
  return target === null
    ? `${value} alcohol-free ${unit}`
    : `${value} of ${String(target)} alcohol-free days`;
}

function alcoholKpi({ week, today }: DayKpiSources): KpiCardProps {
  if (week === undefined) {
    return { label: "Alcohol this week", value: NO_VALUE };
  }
  const { current } = week.comparison;
  return {
    label: `Alcohol ${weekPhrase(week, today)}`,
    ...drinksParts(current.drinks),
    ...drinksComparison(
      week.comparison,
      previousWeekName(week, today),
      isWeekOver(week, today),
    ),
    note: alcoholFreeDaysText(
      current.alcoholFreeDays,
      week.alcohol.alcoholFreeDaysTarget,
    ),
  };
}

export function loggedInWeek(
  week: WeekProgressResponse,
  today?: CalendarDateText,
): string {
  return `${formatDays(week.comparison.current.loggedDays)} logged ${weekPhrase(week, today)}`;
}

function streakKpi({ streak, week, today }: DayKpiSources): KpiCardProps {
  const label = "Streak";
  if (streak === undefined) {
    return { label, value: NO_VALUE };
  }
  return {
    label,
    ...daysParts(streak.current),
    ...(week === undefined ? {} : { comparison: loggedInWeek(week, today) }),
  };
}

export function dayKpis(sources: DayKpiSources): readonly KpiCardProps[] {
  return [
    { ...weightKpi(sources), marker: "body" },
    { ...alcoholKpi(sources), marker: "drinks" },
    { ...streakKpi(sources), marker: "neutral" },
  ];
}
