import type { Language } from "./language.js";

const NON_BREAKING_SPACE = "\u00a0";
const MOST_DECIMALS = 10;
const MONTHS_PER_YEAR = 12;
const A_YEAR = 2024;

export interface Noun {
  readonly one: string;
  readonly several: string;
}

export interface LanguageTools {
  readonly unitSpace: string;
  readonly figure: (value: number) => string;
  readonly grouped: (value: number) => string;
  readonly nounFor: (value: number, noun: Noun) => string;
  readonly count: (value: number, noun: Noun) => string;
  readonly dayMonth: (day: number, month: number) => string;
}

interface LanguageRules {
  readonly locale: string;
  readonly unitSpace: string;
  readonly groupsEveryFigure: boolean;
  readonly dayOfMonth: (day: number) => string;
}

const RULES: Readonly<Record<Language, LanguageRules>> = {
  en: {
    locale: "en-US",
    unitSpace: " ",
    groupsEveryFigure: false,
    dayOfMonth: String,
  },
  fr: {
    locale: "fr-FR",
    unitSpace: NON_BREAKING_SPACE,
    groupsEveryFigure: true,
    dayOfMonth: (day) => (day === 1 ? "1er" : String(day)),
  },
};

function createTools(language: Language): LanguageTools {
  const { locale, unitSpace, groupsEveryFigure, dayOfMonth } = RULES[language];
  const plurals = new Intl.PluralRules(locale);
  const formatted = (useGrouping: boolean): ((value: number) => string) => {
    const numbers = new Intl.NumberFormat(locale, {
      maximumFractionDigits: MOST_DECIMALS,
      useGrouping,
    });
    return (value) => numbers.format(value === 0 ? 0 : value);
  };
  const monthName = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });
  const months = Array.from({ length: MONTHS_PER_YEAR }, (_, index) =>
    monthName.format(new Date(Date.UTC(A_YEAR, index, 1))),
  );
  const figure = formatted(groupsEveryFigure);
  const nounFor = (value: number, { one, several }: Noun): string =>
    plurals.select(Math.abs(value)) === "one" ? one : several;
  return {
    unitSpace,
    figure,
    grouped: formatted(true),
    nounFor,
    count: (value, noun) => `${figure(value)} ${nounFor(value, noun)}`,
    dayMonth: (day, month) => `${dayOfMonth(day)} ${months[month - 1] ?? ""}`,
  };
}

const TOOLS: Readonly<Record<Language, LanguageTools>> = {
  en: createTools("en"),
  fr: createTools("fr"),
};

export function toolsOf(language: Language): LanguageTools {
  return TOOLS[language];
}
