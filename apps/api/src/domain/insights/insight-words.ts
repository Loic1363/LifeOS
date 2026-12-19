import type { Language } from "../language/language.js";
import type { Noun } from "../language/language-tools.js";
import type { StreakSide } from "./fact.js";
import { ENGLISH_INSIGHT_WORDS } from "./insight-words-english.js";
import { FRENCH_INSIGHT_WORDS } from "./insight-words-french.js";
import type {
  Direction,
  MetricExtremes,
  MetricSubject,
  PeriodKind,
} from "./metric.js";

export interface SubjectWords {
  readonly leading: string;
  readonly following: string;
}

export type CountedUnit = "step" | "drink" | "day" | "cup" | "rep";

export interface InsightWords {
  readonly periods: Readonly<Record<PeriodKind, Noun>>;
  readonly units: Readonly<Record<CountedUnit, Noun>>;
  readonly best: string;
  readonly extremes: Readonly<
    Record<MetricExtremes, Readonly<Record<Direction, string>>>
  >;
  readonly subjects: Readonly<Record<MetricSubject, SubjectWords>>;
  readonly streakSides: Readonly<Record<StreakSide, string>>;
  readonly today: string;
  readonly yesterday: string;
  readonly lastNight: string;
  readonly onDay: (day: string) => string;
  readonly thisWeek: string;
  readonly lastWeek: string;
  readonly inWeek: (week: number) => string;
  readonly afterRecord: (when: string, word: string, periods: string) => string;
  readonly afterStreak: (noun: string, subject: string, side: string) => string;
  readonly weekOf: (word: string, subject: string) => string;
  readonly weekWords: Readonly<Record<Direction | "best", string>>;
  readonly afterWeeks: string;
  readonly inLine: (periods: number, noun: Noun) => string;
  readonly afterAverage: (
    when: string,
    periods: number,
    noun: Noun,
    average: string,
  ) => string;
}

const INSIGHT_WORDS: Readonly<Record<Language, InsightWords>> = {
  en: ENGLISH_INSIGHT_WORDS,
  fr: FRENCH_INSIGHT_WORDS,
};

export function insightWordsOf(language: Language): InsightWords {
  return INSIGHT_WORDS[language];
}
