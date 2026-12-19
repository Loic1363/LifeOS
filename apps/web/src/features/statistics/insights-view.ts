import {
  STATISTICS_LINK_MINIMUM_DAYS,
  STATISTICS_PERIODS,
  STATISTICS_SENTENCE_DAYS,
  STATISTICS_SERIES,
  type StatisticsInsightsResponse,
  type StatisticsReadiness,
  type StatisticsSeries,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { addDays, daysBetween, toLocalDate } from "../../data";
import type { Wording } from "../../style";
import {
  LINE_PATTERNS,
  overlayExtent,
  type LinePattern,
  type OverlayArea,
  type OverlaySeries,
} from "../../ui";
import {
  periodInWords,
  startText,
  type AnsweredPeriod,
} from "./insights-period";
import { seriesLabel } from "./series-catalogue";
import { dateWordsOf } from "../../language";

export const FEWEST_SERIES = 2;
export const MOST_SERIES = 4;
export const LINKS_SHOWN = 6;
export const SHORTEST_PERIOD = STATISTICS_PERIODS[0];

const FIRST_CHOICE: readonly StatisticsSeriesKey[] = [
  "alcoholicDrinks",
  "sleepScore",
];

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

function weekdayViews(
  { weekdays, unit }: StatisticsSeries,
  wording: Wording,
): readonly WeekdayView[] {
  const { weekdaysFromMonday } = dateWordsOf(wording.language);
  const { formatShortStatistic } = wording.formats;
  const words = wording.messages.statistics;
  const highest = Math.max(0, ...weekdays.map(({ average }) => average ?? 0));
  return weekdays.map(({ average, days }, index) => ({
    name: weekdaysFromMonday[index] ?? "",
    value: average === null ? NO_AVERAGE : formatShortStatistic(average, unit),
    days: words.days(days),
    share: average === null || highest === 0 ? 0 : average / highest,
  }));
}

export function rangeText(series: StatisticsSeries, wording: Wording): string {
  const { formatStatisticRange } = wording.formats;
  const words = wording.messages.statistics;
  const extent = overlayExtent(series);
  return extent === null
    ? words.noValue
    : formatStatisticRange(extent.lowest, extent.highest, series.unit);
}

function seriesView(
  series: StatisticsSeries,
  pattern: LinePattern,
  wording: Wording,
): SeriesView {
  const { STATISTIC_UNIT_LABELS, formatStatistic } = wording.formats;
  const { key, area, unit, values, averages } = series;
  return {
    key,
    label: seriesLabel(key, wording),
    area,
    pattern,
    values,
    averages,
    formatValue: (value) => formatStatistic(value, unit),
    range: rangeText(series, wording),
    unitLabel: STATISTIC_UNIT_LABELS[unit],
    weekdays: weekdayViews(series, wording),
  };
}

export function chosenViews(
  answer: Pick<StatisticsInsightsResponse, "series">,
  chosen: readonly StatisticsSeriesKey[],
  wording: Wording,
): readonly SeriesView[] {
  const linesOfArea = new Map<OverlayArea, number>();
  return chosen.flatMap((key) => {
    const series = answer.series.find((each) => each.key === key);
    if (series === undefined) {
      return [];
    }
    const earlier = linesOfArea.get(series.area) ?? 0;
    linesOfArea.set(series.area, earlier + 1);
    return [seriesView(series, LINE_PATTERNS[earlier] ?? "solid", wording)];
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
  views: readonly Pick<SeriesView, "label" | "range">[],
  { from, to }: Pick<StatisticsInsightsResponse, "from" | "to">,
  wording: Wording,
): string {
  const { formatDayRange } = wording.formats;
  const words = wording.messages.statistics;
  const series = views.map(({ label, range }) => `${label}, ${range}`);
  return words.overview.summary(
    formatDayRange(toLocalDate(from), toLocalDate(to)),
    series,
  );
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
  wording: Wording,
): readonly LinkView[] {
  const words = wording.messages.statistics;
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
        strength: words.overview.strengths[strength],
        detail: `, ${delayText}, ${words.days(days)}`,
        selected:
          chosen.length === series.length &&
          series.every((key) => chosen.includes(key)),
      };
    },
  );
}

function missingDaysText(
  { pairedDays, daysNeeded }: StatisticsReadiness,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  return pairedDays === 0
    ? words.overview.noSharedDay(daysNeeded)
    : words.overview.closestPair(pairedDays, daysNeeded);
}

export function noLinkMessage(
  answer: AnsweredPeriod &
    Pick<StatisticsInsightsResponse, "links" | "readiness">,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics;
  const { days, links, readiness } = answer;
  if (links.length > 0) {
    return null;
  }
  if (readiness.state !== "enough") {
    return `${words.overview.linkMinimum(STATISTICS_LINK_MINIMUM_DAYS)} ${missingDaysText(readiness, wording)}`;
  }
  return days <= SHORTEST_PERIOD
    ? null
    : words.overview.noLink(periodInWords(answer, wording));
}

export function longerPeriodText(
  answer: AnsweredPeriod,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics;
  return answer.start < answer.from
    ? words.overview.showSince(startText(answer, wording))
    : null;
}

export function shortPeriodNote(
  {
    days,
    links,
    readiness,
    ...period
  }: AnsweredPeriod & Pick<StatisticsInsightsResponse, "links" | "readiness">,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics;
  const saidByReadiness =
    readiness.state !== "enough" && period.start === period.from;
  if (days > SHORTEST_PERIOD || saidByReadiness) {
    return null;
  }
  return links.length === 0
    ? words.overview.tooFewForLinks(days)
    : words.overview.tooFewForMostLinks(days);
}

export function noDataMessage(
  answer: AnsweredPeriod,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  return words.overview.noData(periodInWords(answer, wording));
}

export interface SentenceView {
  readonly title: string;
  readonly text: string;
  readonly said: boolean;
}

function sentencePeriodInWords(
  { start, to }: Pick<AnsweredPeriod, "start" | "to">,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  return daysBetween(start, to) + 1 < STATISTICS_SENTENCE_DAYS
    ? words.period.since(startText({ start, to }, wording))
    : words.period.overLastDays(STATISTICS_SENTENCE_DAYS);
}

export function sentenceViews(
  {
    start,
    to,
    sentences: { day, week, readiness },
  }: Pick<StatisticsInsightsResponse, "sentences" | "start" | "to">,
  wording: Wording,
): readonly SentenceView[] {
  const words = wording.messages.statistics;
  const missing =
    readiness.state === "enough"
      ? ""
      : ` ${words.overview.linksNeed(sentencePeriodInWords({ start, to }, wording), readiness.daysNeeded)}`;
  return [
    {
      title: words.overview.today,
      text: day ?? `${words.overview.nothingToday}${missing}`,
      said: day !== null,
    },
    {
      title: words.overview.thisWeek,
      text: week ?? words.overview.nothingThisWeek,
      said: week !== null,
    },
  ];
}
