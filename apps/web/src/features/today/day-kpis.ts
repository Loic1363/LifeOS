import type {
  CalendarDateText,
  DayResponse,
  GoalsResponse,
  StreakResponse,
  WeekComparison,
  WeekProgressResponse,
} from "@lifeos/contracts";
import { isoWeekOf, type EarlierWeight } from "../../data";
import type { Wording } from "../../style";
import type {
  DeltaDirection,
  DeltaTrend,
  KpiCardProps,
  KpiDelta,
} from "../../ui";

export const NO_VALUE = "–";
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
  wording: Wording,
): KpiDelta {
  const { formatWeight } = wording.formats;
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
  wording: Wording,
): KpiDelta {
  return weightChangeDelta(
    weightKg - earlier.weightKg,
    earlier.weightKg,
    goals,
    wording,
  );
}

export function weekWeightDelta(
  week: WeekProgressResponse,
  goals: GoalsResponse | undefined,
  wording: Wording,
): KpiDelta | null {
  const changeKg = week.comparison.current.weightChangeKg;
  return changeKg === null
    ? null
    : weightChangeDelta(changeKg, week.weight.startWeightKg, goals, wording);
}

export function weekPhrase(
  week: WeekProgressResponse,
  today: CalendarDateText | undefined,
  wording: Wording,
): string {
  const { formatWeekName } = wording.formats;
  const words = wording.messages.today.kpis;
  return isCurrentWeek(week, today)
    ? words.thisWeek
    : words.inWeek(formatWeekName(week.isoWeek));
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
  wording: Wording,
): string {
  const { formatWeekName } = wording.formats;
  const words = wording.messages.today.kpis;
  return isCurrentWeek(week, today)
    ? words.lastWeek
    : formatWeekName(week.comparison.previous.isoWeek);
}

function weekWeightFooter(
  { day, week, goals, today }: DayKpiSources,
  weighed: boolean,
  wording: Wording,
): Pick<KpiCardProps, "delta" | "comparison"> {
  const words = wording.messages.today.kpis;
  if (day === undefined || week === undefined) {
    return {};
  }
  const delta = weekWeightDelta(week, goals, wording);
  if (delta !== null) {
    return { delta, comparison: weekPhrase(week, today, wording) };
  }
  return weighed ? { comparison: words.noEarlierWeight } : {};
}

function weightKpi(sources: DayKpiSources, wording: Wording): KpiCardProps {
  const { weightParts } = wording.formats;
  const words = wording.messages.today.kpis;
  const label = words.weight;
  const { day } = sources;
  if (day === undefined) {
    return { label, value: NO_VALUE };
  }
  if (day.weightKg === null) {
    return {
      label,
      value: NO_VALUE,
      placeholder: words.notLogged,
      ...weekWeightFooter(sources, false, wording),
    };
  }
  return {
    label,
    ...weightParts(day.weightKg),
    ...weekWeightFooter(sources, true, wording),
  };
}

export function isAlcoholFreeSoFar(comparison: WeekComparison): boolean {
  return comparison.current.loggedDays > 0 && comparison.current.drinks === 0;
}

export type DrinksComparison = Pick<KpiCardProps, "delta" | "comparison">;

export function drinksComparison(
  comparison: WeekComparison,
  previousWeek: string,
  weekOver: boolean,
  wording: Wording,
): DrinksComparison {
  const words = wording.messages.today.kpis;
  const { current, previous } = comparison;
  if (isAlcoholFreeSoFar(comparison)) {
    return {
      comparison: weekOver ? words.alcoholFreeWeek : words.alcoholFreeSoFar,
    };
  }
  if (current.loggedDays === 0 || previous.loggedDays === 0) {
    return {};
  }
  const change = current.drinks - previous.drinks;
  if (change === 0) {
    return { comparison: words.sameAs(previousWeek) };
  }
  return {
    delta:
      change < 0
        ? {
            direction: "positive",
            trend: "down",
            label: words.fewer(-change),
          }
        : {
            direction: "negative",
            trend: "up",
            label: words.more(change),
          },
    comparison: words.than(previousWeek),
  };
}

export function alcoholFreeDaysText(
  alcoholFreeDays: number,
  target: number | null,
  wording: Wording,
): string {
  const words = wording.messages.today.kpis;
  return target === null
    ? words.alcoholFreeDays(alcoholFreeDays)
    : words.alcoholFreeDaysOf(alcoholFreeDays, target);
}

function alcoholKpi(
  { week, today }: DayKpiSources,
  wording: Wording,
): KpiCardProps {
  const { drinksParts } = wording.formats;
  const words = wording.messages.today.kpis;
  if (week === undefined) {
    return { label: words.alcohol(words.thisWeek), value: NO_VALUE };
  }
  const { current } = week.comparison;
  return {
    label: words.alcohol(weekPhrase(week, today, wording)),
    ...drinksParts(current.drinks),
    ...drinksComparison(
      week.comparison,
      previousWeekName(week, today, wording),
      isWeekOver(week, today),
      wording,
    ),
    note: alcoholFreeDaysText(
      current.alcoholFreeDays,
      week.alcohol.alcoholFreeDaysTarget,
      wording,
    ),
  };
}

export function loggedInWeek(
  week: WeekProgressResponse,
  today: CalendarDateText | undefined,
  wording: Wording,
): string {
  const { formatDays } = wording.formats;
  const words = wording.messages.today.kpis;
  return words.daysLogged(
    formatDays(week.comparison.current.loggedDays),
    weekPhrase(week, today, wording),
  );
}

function streakKpi(
  { streak, week, today }: DayKpiSources,
  wording: Wording,
): KpiCardProps {
  const { daysParts } = wording.formats;
  const words = wording.messages.today.kpis;
  const label = words.streak;
  if (streak === undefined) {
    return { label, value: NO_VALUE };
  }
  return {
    label,
    ...daysParts(streak.current),
    ...(week === undefined
      ? {}
      : { comparison: loggedInWeek(week, today, wording) }),
  };
}

export function dayKpis(
  sources: DayKpiSources,
  wording: Wording,
): readonly KpiCardProps[] {
  return [
    { ...weightKpi(sources, wording), marker: "body" },
    { ...alcoholKpi(sources, wording), marker: "drinks" },
    { ...streakKpi(sources, wording), marker: "neutral" },
  ];
}
