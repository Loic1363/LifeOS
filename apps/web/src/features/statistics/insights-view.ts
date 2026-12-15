import {
  STATISTICS_DEFAULT_PERIOD,
  STATISTICS_LINK_MINIMUM_DAYS,
  STATISTICS_PERIODS,
  STATISTICS_SENTENCE_DAYS,
  STATISTICS_SERIES,
  type StatisticsInsightsResponse,
  type StatisticsLinkStrength,
  type StatisticsPeriodDays,
  type StatisticsReadiness,
  type StatisticsSeries,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { addDays, toLocalDate } from "../../data";
import {
  STATISTIC_UNIT_LABELS,
  formatDayRange,
  formatShortStatistic,
  formatStatistic,
  formatStatisticRange,
} from "../../style";
import {
  LINE_PATTERNS,
  overlayExtent,
  type LinePattern,
  type OverlayArea,
  type OverlaySeries,
} from "../../ui";

export const FEWEST_SERIES = 2;
export const MOST_SERIES = 4;
export const LINKS_SHOWN = 6;
export const SHORTEST_PERIOD = STATISTICS_PERIODS[0];

export const PAGE_TITLE = "Insights";
export const SECTION_NAME = "Statistics";
export const CHART_TITLE = "Series together";
export const CHART_NOTE =
  "Each line runs from its own lowest to its own highest value.";
export const SMOOTHED_NOTE = "7-day average";
export const LINKS_TITLE = "Strongest links";
export const WEEKDAYS_TITLE = "Weekday averages";
export const TODAY_TITLE = "Today";
export const WEEK_TITLE = "This week";
export const LOAD_FAILURE = "Couldn't load the insights";
export const SHOW_FEWER_LINKS = "Show fewer";
export const SHOW_LONGER_PERIOD = `Show ${String(STATISTICS_DEFAULT_PERIOD)} days`;
export const NOTHING_FOR_TODAY = "Nothing reliable to say today.";
export const NOTHING_FOR_THE_WEEK = "Nothing reliable to say this week.";
export const EMPTY_CHART = "No value for these series in this period";

export const SERIES_LABELS: Readonly<Record<StatisticsSeriesKey, string>> = {
  weight: "Weight",
  sleepScore: "Sleep score",
  sleepDuration: "Sleep duration",
  deepSleep: "Deep sleep",
  steps: "Steps",
  runningDistance: "Running",
  restingHeartRate: "Resting heart rate",
  stress: "Stress",
  bodyBattery: "Body Battery",
  alcoholicDrinks: "Alcoholic drinks",
  coffee: "Coffee",
  water: "Water",
  outings: "Outings",
  mood: "Mood",
  energy: "Energy",
  gymSets: "Gym sets",
  englishTime: "English time",
  pagesRead: "Pages read",
  newWords: "New words",
};

const FIRST_CHOICE: readonly StatisticsSeriesKey[] = [
  "alcoholicDrinks",
  "sleepScore",
];

const STRENGTH_WORDS: Readonly<Record<StatisticsLinkStrength, string>> = {
  light: "Light",
  clear: "Clear",
  strong: "Strong",
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const NO_AVERAGE = "–";

export type InsightsSpan = "split" | "stacked";

export interface InsightsLimits {
  readonly insightsSplit: number;
}

export function insightsSpanAt(
  width: number,
  limits: InsightsLimits,
): InsightsSpan {
  return width > 0 && width < limits.insightsSplit ? "stacked" : "split";
}

export function periodOf(text: string | null): StatisticsPeriodDays {
  return (
    STATISTICS_PERIODS.find((days) => String(days) === text) ??
    STATISTICS_DEFAULT_PERIOD
  );
}

export function chosenSeriesOf(
  text: string | null,
): readonly StatisticsSeriesKey[] | null {
  const names = new Set(text?.split(",") ?? []);
  const chosen = [...names].flatMap(
    (name) => STATISTICS_SERIES.find((key) => key === name) ?? [],
  );
  return chosen.length < FEWEST_SERIES ? null : chosen.slice(0, MOST_SERIES);
}

function daysWithValue(series: StatisticsSeries): number {
  return series.values.filter((value) => value !== null).length;
}

export function firstSeriesOf(
  answer: Pick<StatisticsInsightsResponse, "links" | "series">,
): readonly StatisticsSeriesKey[] {
  const [strongest] = answer.links;
  if (strongest !== undefined) {
    return [strongest.first, strongest.second];
  }
  const known = answer.series
    .filter((series) => daysWithValue(series) > 0)
    .sort((left, right) => daysWithValue(right) - daysWithValue(left))
    .map((series) => series.key);
  return FIRST_CHOICE.every((key) => known.includes(key))
    ? FIRST_CHOICE
    : [...known, ...FIRST_CHOICE.filter((key) => !known.includes(key))].slice(
        0,
        FEWEST_SERIES,
      );
}

export interface WeekdayView {
  readonly name: string;
  readonly value: string;
  readonly days: string;
  readonly share: number;
}

export interface SeriesView extends OverlaySeries {
  readonly key: StatisticsSeriesKey;
  readonly range: string;
  readonly unitLabel: string;
  readonly weekdays: readonly WeekdayView[];
}

export function daysText(days: number): string {
  return `${String(days)} ${days === 1 ? "day" : "days"}`;
}

function moreDaysText(days: number): string {
  return `${String(days)} more ${days === 1 ? "day" : "days"}`;
}

function weekdayViews({
  weekdays,
  unit,
}: StatisticsSeries): readonly WeekdayView[] {
  const highest = Math.max(0, ...weekdays.map(({ average }) => average ?? 0));
  return weekdays.map(({ average, days }, index) => ({
    name: WEEKDAYS[index] ?? "",
    value: average === null ? NO_AVERAGE : formatShortStatistic(average, unit),
    days: daysText(days),
    share: average === null || highest === 0 ? 0 : average / highest,
  }));
}

function rangeText(series: StatisticsSeries): string {
  const extent = overlayExtent(series);
  return extent === null
    ? "no value"
    : formatStatisticRange(extent.lowest, extent.highest, series.unit);
}

function seriesView(
  series: StatisticsSeries,
  pattern: LinePattern,
): SeriesView {
  const { key, area, unit, values, averages } = series;
  return {
    key,
    label: SERIES_LABELS[key],
    area,
    pattern,
    values,
    averages,
    formatValue: (value) => formatStatistic(value, unit),
    range: rangeText(series),
    unitLabel: STATISTIC_UNIT_LABELS[unit],
    weekdays: weekdayViews(series),
  };
}

export function chosenViews(
  answer: Pick<StatisticsInsightsResponse, "series">,
  chosen: readonly StatisticsSeriesKey[],
): readonly SeriesView[] {
  const linesOfArea = new Map<OverlayArea, number>();
  return chosen.flatMap((key) => {
    const series = answer.series.find((each) => each.key === key);
    if (series === undefined) {
      return [];
    }
    const earlier = linesOfArea.get(series.area) ?? 0;
    linesOfArea.set(series.area, earlier + 1);
    return [seriesView(series, LINE_PATTERNS[earlier] ?? "solid")];
  });
}

export function daysOf({
  from,
  days,
}: Pick<StatisticsInsightsResponse, "from" | "days">): readonly Date[] {
  return Array.from({ length: days }, (_, index) =>
    toLocalDate(addDays(from, index)),
  );
}

export function chartSummary(
  views: readonly SeriesView[],
  { from, to }: Pick<StatisticsInsightsResponse, "from" | "to">,
): string {
  const series = views.map(({ label, range }) => `${label}, ${range}`);
  return `${formatDayRange(toLocalDate(from), toLocalDate(to))}. ${series.join(". ")}.`;
}

export interface LinkView {
  readonly key: string;
  readonly series: readonly StatisticsSeriesKey[];
  readonly areas: readonly OverlayArea[];
  readonly text: string;
  readonly strength: string;
  readonly detail: string;
  readonly selected: boolean;
}

export function linkViews(
  answer: Pick<StatisticsInsightsResponse, "links" | "series">,
  chosen: readonly StatisticsSeriesKey[],
): readonly LinkView[] {
  const areaOf = (key: StatisticsSeriesKey): OverlayArea =>
    answer.series.find((series) => series.key === key)?.area ?? "neutral";
  return answer.links.map(
    ({ first, second, text, strength, delayText, days }) => {
      const series = [first, second];
      return {
        key: series.join("-"),
        series,
        areas: series.map(areaOf),
        text,
        strength: STRENGTH_WORDS[strength],
        detail: `, ${delayText}, ${daysText(days)}`,
        selected:
          chosen.length === series.length &&
          series.every((key) => chosen.includes(key)),
      };
    },
  );
}

export function moreLinksText(hidden: number): string {
  return `Show ${String(hidden)} more`;
}

function missingDaysText({
  pairedDays,
  daysNeeded,
}: StatisticsReadiness): string {
  return pairedDays === 0
    ? `No two series share a day yet: ${moreDaysText(daysNeeded)}.`
    : `The closest pair has ${String(pairedDays)}: ${moreDaysText(daysNeeded)}.`;
}

export function noLinkMessage({
  days,
  links,
  readiness,
}: Pick<StatisticsInsightsResponse, "days" | "links" | "readiness">):
  string | null {
  if (links.length > 0) {
    return null;
  }
  if (readiness.state !== "enough") {
    return `Links need ${String(STATISTICS_LINK_MINIMUM_DAYS)} days with both values. ${missingDaysText(readiness)}`;
  }
  return days === SHORTEST_PERIOD
    ? null
    : `No reliable link over the last ${String(days)} days. A link is listed only when chance is an unlikely explanation.`;
}

export function shortPeriodNote({
  days,
  links,
}: Pick<StatisticsInsightsResponse, "days" | "links">): string | null {
  if (days !== SHORTEST_PERIOD) {
    return null;
  }
  const which = links.length === 0 ? "links" : "most links";
  return `${String(SHORTEST_PERIOD)} days are too few for ${which}.`;
}

export function noDataMessage(days: StatisticsPeriodDays): string {
  return `No daily value in the last ${String(days)} days. Log a day or sync Garmin, and the series appear here.`;
}

export interface SentenceView {
  readonly title: string;
  readonly text: string;
  readonly said: boolean;
}

export function sentenceViews({
  sentences: { day, week, readiness },
}: Pick<StatisticsInsightsResponse, "sentences">): readonly SentenceView[] {
  const missing =
    readiness.state === "enough"
      ? ""
      : ` Links over the last ${String(STATISTICS_SENTENCE_DAYS)} days need ${moreDaysText(readiness.daysNeeded)}.`;
  return [
    {
      title: TODAY_TITLE,
      text: day ?? `${NOTHING_FOR_TODAY}${missing}`,
      said: day !== null,
    },
    {
      title: WEEK_TITLE,
      text: week ?? NOTHING_FOR_THE_WEEK,
      said: week !== null,
    },
  ];
}
