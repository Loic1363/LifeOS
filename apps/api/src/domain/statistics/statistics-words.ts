import type { Language } from "../language/language.js";
import type { Noun } from "../language/language-tools.js";
import { ENGLISH_STATISTICS_WORDS } from "./statistics-words-english.js";
import { FRENCH_STATISTICS_WORDS } from "./statistics-words-french.js";
import type { HabitKey } from "./habits.js";
import type { LinkDelay } from "./series-links.js";
import type { StatisticSeriesKey, StatisticUnit } from "./statistic-series.js";

export type SeriesSide = "high" | "low";

export interface SeriesWording {
  readonly high: string;
  readonly low: string;
  readonly highAtMoment?: string;
  readonly lowAtMoment?: string;
  readonly plural: boolean;
  readonly amountOf: (value: number) => string;
  readonly readingOf: (value: number) => string;
}

export interface HabitWording {
  readonly name: string;
  readonly plural: boolean;
}

export interface MomentWording {
  readonly text: string;
  readonly alone: string;
  readonly from: string;
  readonly until: string;
}

export interface BestDayMoments {
  readonly dayBefore: string;
  readonly sameNight: string;
  readonly nightBefore: string;
  readonly followingDay: string;
  readonly sameDay: string;
}

export type TargetNoun =
  | "gymSession"
  | "englishEpisode"
  | "page"
  | "drink"
  | "kilometre"
  | "newWord"
  | "outing";

export interface StatisticsWords {
  readonly series: Readonly<Record<StatisticSeriesKey, SeriesWording>>;
  readonly habits: Readonly<Record<HabitKey, HabitWording>>;
  readonly differenceUnits: Readonly<Record<StatisticUnit, Noun>>;
  readonly delays: Readonly<Record<LinkDelay, string>>;
  readonly bestDayMoments: BestDayMoments;
  readonly dayMoments: readonly MomentWording[];
  readonly nightMoments: readonly MomentWording[];
  readonly listed: (texts: readonly string[]) => string;
  readonly interval: (low: string, high: string, unit: string | null) => string;
  readonly goWith: (
    leading: string,
    plural: boolean,
    following: string,
  ) => string;
  readonly since: (day: string) => string;
  readonly overLastDays: (days: number) => string;
  readonly overPeriod: (
    period: string,
    clause: string,
    delay: string,
  ) => string;
  readonly lastNightReading: (reading: string) => string;
  readonly yesterdayReading: (reading: string) => string;
  readonly recentAverage: (
    days: number,
    recent: string,
    usual: string,
    period: string,
  ) => string;
  readonly milestone: (
    thresholdKg: number,
    remainingKg: number,
    weeks: number,
  ) => string;
  readonly weeklyTarget: (target: number, noun: TargetNoun) => string;
  readonly weeklyMaximum: (drinks: number) => string;
  readonly targetWeight: (kilograms: number) => string;
  readonly weekSoFar: (
    amount: number,
    target: number,
    noun: TargetNoun,
  ) => string;
  readonly weekSoFarAtMost: (drinks: number, limit: number) => string;
  readonly habitNotReady: (days: number, measureDays: number) => string;
  readonly noHabitClear: string;
  readonly favorable: string;
  readonly unfavorable: string;
  readonly labelled: (label: string, text: string) => string;
  readonly clearest: (texts: readonly string[]) => string;
  readonly withDifference: (text: string, difference: string) => string;
  readonly bestDayNames: Readonly<
    Record<"mood" | "energy" | "sleepScore", string>
  >;
  readonly bestAgainstWorst: (
    name: string,
    best: number,
    worst: number,
    differences: readonly string[],
  ) => string;
  readonly noSeriesClear: string;
  readonly daysTooAlike: string;
  readonly tooFewBestDays: (minimumDays: number, daysNeeded: number) => string;
  readonly aftermathNotReady: (days: number, measureDays: number) => string;
  readonly nothingClearAfter: (trigger: string) => string;
  readonly clearAfter: (
    trigger: string,
    effects: readonly string[],
    unclearOutcomes: number,
  ) => string;
  readonly onlyAt: (moment: MomentWording) => string;
  readonly until: (moment: MomentWording) => string;
  readonly onlyBetween: (first: MomentWording, last: MomentWording) => string;
  readonly progressTooEarly: (windowDays: number, daysLeft: number) => string;
  readonly nothingBetterSince: (since: string) => string;
  readonly betterSince: (since: string, texts: readonly string[]) => string;
}

const STATISTICS_WORDS: Readonly<Record<Language, StatisticsWords>> = {
  en: ENGLISH_STATISTICS_WORDS,
  fr: FRENCH_STATISTICS_WORDS,
};

export function statisticsWordsOf(language: Language): StatisticsWords {
  return STATISTICS_WORDS[language];
}
