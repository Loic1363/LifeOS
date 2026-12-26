import type { Language } from "./languages";

const NON_BREAKING_SPACE = "\u00a0";
const MOST_DECIMALS = 10;

export interface Noun {
  readonly one: string;
  readonly several: string;
}

export interface LanguageTools {
  readonly language: Language;
  readonly unitSpace: string;
  readonly decimalSign: string;
  readonly figure: (value: number) => string;
  readonly grouped: (value: number) => string;
  readonly fixed: (value: number, decimals: number) => string;
  readonly shaped: (
    value: number,
    decimals: number,
    grouped: boolean,
  ) => string;
  readonly isOne: (value: number) => boolean;
  readonly nounFor: (value: number, noun: Noun) => string;
  readonly count: (value: number, noun: Noun) => string;
}

interface NumberRules {
  readonly locale: string;
  readonly unitSpace: string;
  readonly decimalSign: string;
  readonly groupsEveryFigure: boolean;
}

const NUMBER_RULES: Readonly<Record<Language, NumberRules>> = {
  en: {
    locale: "en-US",
    unitSpace: " ",
    decimalSign: ".",
    groupsEveryFigure: false,
  },
  fr: {
    locale: "fr-FR",
    unitSpace: NON_BREAKING_SPACE,
    decimalSign: ",",
    groupsEveryFigure: true,
  },
};

function withoutNegativeZero(value: number): number {
  return value === 0 ? 0 : value;
}

function createTools(language: Language): LanguageTools {
  const { locale, unitSpace, decimalSign, groupsEveryFigure } =
    NUMBER_RULES[language];
  const plurals = new Intl.PluralRules(locale);
  const numbers = new Intl.NumberFormat(locale, {
    maximumFractionDigits: MOST_DECIMALS,
  });
  const ungrouped = new Intl.NumberFormat(locale, {
    maximumFractionDigits: MOST_DECIMALS,
    useGrouping: false,
  });
  const grouped = (value: number): string =>
    numbers.format(withoutNegativeZero(value));
  const figure = groupsEveryFigure
    ? grouped
    : (value: number): string => ungrouped.format(withoutNegativeZero(value));
  const isOne = (value: number): boolean =>
    plurals.select(Math.abs(value)) === "one";
  const nounFor = (value: number, { one, several }: Noun): string =>
    isOne(value) ? one : several;
  return {
    language,
    unitSpace,
    decimalSign,
    figure,
    grouped,
    fixed: (value, decimals) =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: groupsEveryFigure,
      }).format(value),
    shaped: (value, decimals, grouping) =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: grouping,
      }).format(withoutNegativeZero(value)),
    isOne,
    nounFor,
    count: (value, noun) => `${figure(value)} ${nounFor(value, noun)}`,
  };
}

const TOOLS: Readonly<Record<Language, LanguageTools>> = {
  en: createTools("en"),
  fr: createTools("fr"),
};

export function toolsOf(language: Language): LanguageTools {
  return TOOLS[language];
}
