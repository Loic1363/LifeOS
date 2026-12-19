import type { Language } from "../language/language.js";
import { type Noun, toolsOf } from "../language/language-tools.js";
import { roundTo } from "../numbers/rounding.js";
import type { Difference } from "./group-comparison.js";
import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
  type StatisticUnit,
} from "./statistic-series.js";
import { statisticsWordsOf } from "./statistics-words.js";

interface DifferenceUnit {
  readonly noun: Noun;
  readonly decimals: number;
  readonly size: number;
}

const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const MINUS = "−";

const DECIMALS: Readonly<Record<StatisticUnit, number>> = {
  kilograms: 1,
  score: 0,
  seconds: 0,
  steps: 0,
  metres: 1,
  beatsPerMinute: 0,
  drinks: 1,
  cups: 1,
  millilitres: 1,
  outings: 1,
  outOfFive: 1,
  sets: 1,
  pages: 1,
  words: 1,
};

const SIZES: Partial<Record<StatisticUnit, number>> = {
  seconds: SECONDS_PER_MINUTE,
  metres: 1000,
  millilitres: 1000,
};

const SYMBOL_UNITS: ReadonlySet<StatisticUnit> = new Set([
  "kilograms",
  "seconds",
  "metres",
  "beatsPerMinute",
  "millilitres",
]);

function signOf(value: number): string {
  if (value === 0) {
    return "";
  }
  return value > 0 ? "+" : MINUS;
}

function decimalsFor(
  amounts: readonly number[],
  { decimals }: DifferenceUnit,
): number {
  return amounts.some(
    (amount) => amount !== 0 && roundTo(Math.abs(amount), decimals) === 0,
  )
    ? decimals + 1
    : decimals;
}

function figureOf(
  amount: number,
  decimals: number,
  language: Language,
): string {
  const shown = roundTo(amount, decimals);
  return `${signOf(shown)}${toolsOf(language).grouped(Math.abs(shown))}`;
}

function hoursAndMinutes(minutes: number, language: Language): string | null {
  const whole = Math.round(Math.abs(minutes));
  if (whole < MINUTES_PER_HOUR) {
    return null;
  }
  const { unitSpace } = toolsOf(language);
  const rest = whole % MINUTES_PER_HOUR;
  const hours = `${signOf(minutes)}${String(Math.floor(whole / MINUTES_PER_HOUR))}${unitSpace}h`;
  return rest === 0 ? hours : [hours, String(rest), "min"].join(unitSpace);
}

export interface DifferenceTexts {
  readonly text: string;
  readonly intervalText: string;
}

export function differenceTexts(
  key: StatisticSeriesKey,
  { value, low, high }: Pick<Difference, "value" | "low" | "high">,
  language: Language,
): DifferenceTexts {
  const { unit } = STATISTIC_SERIES[key];
  const { nounFor, unitSpace } = toolsOf(language);
  const { differenceUnits, interval } = statisticsWordsOf(language);
  const definition: DifferenceUnit = {
    noun: differenceUnits[unit],
    decimals: DECIMALS[unit],
    size: SIZES[unit] ?? 1,
  };
  const inUnit = (each: number): number => each / definition.size;
  const decimals = decimalsFor([value, low, high].map(inUnit), definition);
  const longText = (each: number): string | null =>
    unit === "seconds" ? hoursAndMinutes(inUnit(each), language) : null;
  const amountText = (amount: number): string =>
    [
      figureOf(amount, decimals, language),
      nounFor(roundTo(amount, decimals), definition.noun),
    ].join(SYMBOL_UNITS.has(unit) ? unitSpace : " ");
  const textOf = (each: number): string =>
    longText(each) ?? amountText(inUnit(each));
  const isLong = longText(low) !== null || longText(high) !== null;
  const endText = (end: number): string =>
    isLong ? textOf(end) : figureOf(inUnit(end), decimals, language);
  return {
    text: textOf(value),
    intervalText: interval(
      endText(low),
      endText(high),
      isLong ? null : definition.noun.several,
    ),
  };
}

export function sideOfDifference(
  key: StatisticSeriesKey,
  { value }: Pick<Difference, "value">,
  language: Language,
): string {
  return statisticsWordsOf(language).series[key][value > 0 ? "high" : "low"];
}

export function sideAtMoment(
  key: StatisticSeriesKey,
  { value }: Pick<Difference, "value">,
  momentText: string,
  language: Language,
): string {
  const { high, low, highAtMoment, lowAtMoment } =
    statisticsWordsOf(language).series[key];
  const side = value > 0 ? (highAtMoment ?? high) : (lowAtMoment ?? low);
  return `${side} ${momentText}`;
}
