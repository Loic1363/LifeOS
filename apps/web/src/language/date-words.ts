import type { Language } from "./languages";

export interface DateWords {
  readonly weekday: (date: Date) => string;
  readonly weekdayInFull: (date: Date) => string;
  readonly month: (date: Date) => string;
  readonly monthInFull: (date: Date) => string;
  readonly dayOfMonth: (date: Date) => string;
  readonly weekdaysFromMonday: readonly string[];
  readonly weekdaysInFullFromMonday: readonly string[];
}

const LOCALES: Readonly<Record<Language, string>> = {
  en: "en-US",
  fr: "fr-FR",
};

const MONTHS_PER_YEAR = 12;
const DAYS_PER_WEEK = 7;
const A_YEAR = 2024;
const A_MONDAY_OF_JANUARY = 1;
const SUNDAY_FROM_MONDAY = 6;

type NameWidth = "short" | "long";

function weekdayNames(locale: string, weekday: NameWidth): readonly string[] {
  const names = new Intl.DateTimeFormat(locale, { weekday, timeZone: "UTC" });
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
    names.format(new Date(Date.UTC(A_YEAR, 0, A_MONDAY_OF_JANUARY + index))),
  );
}

function monthNames(locale: string, month: NameWidth): readonly string[] {
  const names = new Intl.DateTimeFormat(locale, { month, timeZone: "UTC" });
  return Array.from({ length: MONTHS_PER_YEAR }, (_, index) =>
    names.format(new Date(Date.UTC(A_YEAR, index, 1))),
  );
}

function weekdayIndex(date: Date): number {
  return (date.getDay() + SUNDAY_FROM_MONDAY) % DAYS_PER_WEEK;
}

const DAY_OF_MONTH: Readonly<Record<Language, (day: number) => string>> = {
  en: String,
  fr: (day) => (day === 1 ? "1er" : String(day)),
};

function createDateWords(language: Language): DateWords {
  const locale = LOCALES[language];
  const weekdays = weekdayNames(locale, "short");
  const weekdaysInFull = weekdayNames(locale, "long");
  const months = monthNames(locale, "short");
  const monthsInFull = monthNames(locale, "long");
  return {
    weekday: (date) => weekdays[weekdayIndex(date)] ?? "",
    weekdayInFull: (date) => weekdaysInFull[weekdayIndex(date)] ?? "",
    month: (date) => months[date.getMonth()] ?? "",
    monthInFull: (date) => monthsInFull[date.getMonth()] ?? "",
    dayOfMonth: (date) => DAY_OF_MONTH[language](date.getDate()),
    weekdaysFromMonday: weekdays,
    weekdaysInFullFromMonday: weekdaysInFull,
  };
}

const DATE_WORDS: Readonly<Record<Language, DateWords>> = {
  en: createDateWords("en"),
  fr: createDateWords("fr"),
};

export function dateWordsOf(language: Language): DateWords {
  return DATE_WORDS[language];
}
