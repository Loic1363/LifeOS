import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import type { Goals } from "../goals/goals.js";
import type { WeeklyTargets } from "../goals/weekly-targets.js";
import { averageOf } from "../insights/series.js";
import type { Language } from "../language/language.js";
import { roundTo } from "../numbers/rounding.js";
import type { NextThreshold } from "../weight/next-threshold.js";
import {
  type DailySeries,
  type DailyValues,
  presentValues,
} from "./daily-values.js";
import { spreadOf } from "./averages.js";
import { goalSentence, weekSoFarSentence } from "./goal-wording.js";
import { linkSentence } from "./link-wording.js";
import type { SeriesLink } from "./series-links.js";
import {
  STATISTIC_SERIES,
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import {
  LINK_MINIMUM_PAIRED_DAYS,
  RECENT_CLEAR_DEVIATIONS,
  RECENT_DAYS,
  RECENT_MINIMUM_DAYS,
  UNUSUAL_SHARE,
} from "./statistics-thresholds.js";
import { type SeriesSide, statisticsWordsOf } from "./statistics-words.js";

export interface SentenceSources {
  readonly today: CalendarDate;
  readonly language: Language;
  readonly periodText: string;
  readonly series: DailySeries;
  readonly links: readonly SeriesLink[];
  readonly goals: Goals;
  readonly week: Pick<WeeklyTargets, "targets" | "drinks">;
  readonly milestone: NextThreshold | null;
}

export interface InsightSentences {
  readonly day: string | null;
  readonly week: string | null;
}

interface ChosenSentence {
  readonly text: string;
  readonly link: SeriesLink;
}

const THROUGH_TODAY = 1;
const THROUGH_YESTERDAY = 2;

function unusualSide(
  value: number,
  values: readonly number[],
): SeriesSide | null {
  const ordered = [...values].sort((left, right) => left - right);
  const middle = ordered[Math.floor(ordered.length / 2)] ?? value;
  const asHigh = values.filter((each) => each >= value).length;
  const asLow = values.filter((each) => each <= value).length;
  const few = values.length * UNUSUAL_SHARE;
  if (value > middle && asHigh <= few) {
    return "high";
  }
  return value < middle && asLow <= few ? "low" : null;
}

function latestReading(
  key: StatisticSeriesKey,
  values: DailyValues,
): number | null {
  const daysBack = STATISTIC_SERIES[key].ofTheNight
    ? THROUGH_TODAY
    : THROUGH_YESTERDAY;
  return values.at(-daysBack) ?? null;
}

function unusualDaySentence(
  link: SeriesLink,
  {
    series,
    periodText,
    language,
  }: Pick<SentenceSources, "series" | "periodText" | "language">,
): string | null {
  const { first } = link;
  const reading = latestReading(first, series[first]);
  const side =
    reading === null
      ? null
      : unusualSide(reading, presentValues(series[first]));
  if (reading === null || side === null) {
    return null;
  }
  const {
    series: wordings,
    lastNightReading,
    yesterdayReading,
  } = statisticsWordsOf(language);
  const readingText = wordings[first].readingOf(reading);
  const opening = STATISTIC_SERIES[first].ofTheNight
    ? lastNightReading(readingText)
    : yesterdayReading(readingText);
  return `${opening} ${linkSentence(link, periodText, language, side)}`;
}

function firstSentence(
  links: readonly SeriesLink[],
  sentenceOf: (link: SeriesLink) => string | null,
): ChosenSentence | null {
  for (const link of links) {
    const text = sentenceOf(link);
    if (text !== null) {
      return { text, link };
    }
  }
  return null;
}

function ofEitherSeries(
  link: SeriesLink,
  sentenceOf: (key: StatisticSeriesKey) => string | null,
): string | null {
  return sentenceOf(link.first) ?? sentenceOf(link.second);
}

function sentenceOfTheDay({
  series,
  links,
  goals,
  periodText,
  language,
}: SentenceSources): ChosenSentence | null {
  return (
    firstSentence(links, (link) =>
      unusualDaySentence(link, { series, periodText, language }),
    ) ??
    firstSentence(links, (link) => {
      const goal = ofEitherSeries(link, (key) =>
        goalSentence(key, goals, language),
      );
      return goal === null
        ? null
        : `${linkSentence(link, periodText, language)} ${goal}`;
    }) ??
    firstSentence(links, (link) => linkSentence(link, periodText, language))
  );
}

interface RecentChange {
  readonly key: StatisticSeriesKey;
  readonly recent: number;
  readonly usual: number;
  readonly deviations: number;
}

function recentChange(
  key: StatisticSeriesKey,
  values: DailyValues,
): RecentChange | null {
  const finished = STATISTIC_SERIES[key].knownToday
    ? values
    : values.slice(0, -1);
  const latest = presentValues(finished.slice(-RECENT_DAYS));
  const earlier = presentValues(finished.slice(0, -RECENT_DAYS));
  const recent = averageOf(latest);
  const before = averageOf(earlier);
  const usual = averageOf(presentValues(finished));
  if (
    recent === null ||
    before === null ||
    usual === null ||
    latest.length < RECENT_MINIMUM_DAYS ||
    earlier.length < LINK_MINIMUM_PAIRED_DAYS
  ) {
    return null;
  }
  const margin =
    spreadOf(earlier, before) *
    Math.sqrt(1 / latest.length + 1 / earlier.length);
  const deviations = margin === 0 ? 0 : Math.abs(recent - before) / margin;
  return deviations < RECENT_CLEAR_DEVIATIONS
    ? null
    : { key, recent, usual, deviations };
}

function recentChangeSentence({
  series,
  periodText,
  language,
}: Pick<SentenceSources, "series" | "periodText" | "language">): string | null {
  const [clearest] = STATISTIC_SERIES_KEYS.flatMap((key) => {
    const change = recentChange(key, series[key]);
    return change === null ? [] : [change];
  }).sort((left, right) => right.deviations - left.deviations);
  if (clearest === undefined) {
    return null;
  }
  const { series: wordings, recentAverage } = statisticsWordsOf(language);
  const { readingOf, amountOf } = wordings[clearest.key];
  return recentAverage(
    RECENT_DAYS,
    readingOf(clearest.recent),
    amountOf(clearest.usual),
    periodText,
  );
}

function milestoneSentence(
  milestone: NextThreshold | null,
  today: CalendarDate,
  language: Language,
): string | null {
  if (milestone?.estimatedDate == null) {
    return null;
  }
  const weeks = Math.max(
    1,
    Math.round(daysBetween(today, milestone.estimatedDate) / DAYS_PER_WEEK),
  );
  return statisticsWordsOf(language).milestone(
    milestone.thresholdKg,
    roundTo(milestone.remainingKg, 1),
    weeks,
  );
}

function sentenceOfTheWeek(
  {
    today,
    language,
    periodText,
    series,
    links,
    week,
    milestone,
  }: SentenceSources,
  saidToday: SeriesLink | null,
): string | null {
  const target = firstSentence(
    links.filter((link) => link !== saidToday),
    (link) => {
      const soFar = ofEitherSeries(link, (key) =>
        weekSoFarSentence(key, week, language),
      );
      return soFar === null
        ? null
        : `${soFar} ${linkSentence(link, periodText, language)}`;
    },
  );
  return (
    target?.text ??
    recentChangeSentence({ series, periodText, language }) ??
    milestoneSentence(milestone, today, language)
  );
}

export function insightSentences(sources: SentenceSources): InsightSentences {
  const day = sentenceOfTheDay(sources);
  return {
    day: day?.text ?? null,
    week: sentenceOfTheWeek(sources, day?.link ?? null),
  };
}
