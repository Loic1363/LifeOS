import { roundTo } from "../numbers/rounding.js";
import type { Difference } from "./group-comparison.js";
import { SERIES_WORDING } from "./series-wording.js";
import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
  type StatisticUnit,
} from "./statistic-series.js";

interface DifferenceUnit {
  readonly one: string;
  readonly several: string;
  readonly decimals: number;
  readonly size: number;
}

const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const THOUSANDS_GROUP = /\B(?=(\d{3})+(?!\d))/g;
const MINUS = "−";

function unitOf(
  one: string,
  several = one,
  decimals = 1,
  size = 1,
): DifferenceUnit {
  return { one, several, decimals, size };
}

const DIFFERENCE_UNITS: Readonly<Record<StatisticUnit, DifferenceUnit>> = {
  kilograms: unitOf("kg"),
  score: unitOf("point", "points", 0),
  seconds: unitOf("min", "min", 0, SECONDS_PER_MINUTE),
  steps: unitOf("step", "steps", 0),
  metres: unitOf("km", "km", 1, 1000),
  beatsPerMinute: unitOf("bpm", "bpm", 0),
  drinks: unitOf("drink", "drinks"),
  cups: unitOf("cup", "cups"),
  millilitres: unitOf("L", "L", 1, 1000),
  outings: unitOf("outing", "outings"),
  outOfFive: unitOf("on 5"),
  sets: unitOf("set", "sets"),
  pages: unitOf("page", "pages"),
  words: unitOf("word", "words"),
};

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

function figureOf(amount: number, decimals: number): string {
  const shown = roundTo(amount, decimals);
  const [whole = "0", rest] = String(Math.abs(shown)).split(".");
  const grouped = whole.replace(THOUSANDS_GROUP, ",");
  return `${signOf(shown)}${rest === undefined ? grouped : `${grouped}.${rest}`}`;
}

function hoursAndMinutes(minutes: number): string | null {
  const whole = Math.round(Math.abs(minutes));
  if (whole < MINUTES_PER_HOUR) {
    return null;
  }
  const rest = whole % MINUTES_PER_HOUR;
  const hours = `${signOf(minutes)}${String(Math.floor(whole / MINUTES_PER_HOUR))} h`;
  return rest === 0 ? hours : `${hours} ${String(rest)} min`;
}

function amountText(
  amount: number,
  decimals: number,
  { one, several }: DifferenceUnit,
): string {
  const isOne = Math.abs(roundTo(amount, decimals)) === 1;
  return `${figureOf(amount, decimals)} ${isOne ? one : several}`;
}

export interface DifferenceTexts {
  readonly text: string;
  readonly intervalText: string;
}

export function differenceTexts(
  key: StatisticSeriesKey,
  { value, low, high }: Pick<Difference, "value" | "low" | "high">,
): DifferenceTexts {
  const { unit } = STATISTIC_SERIES[key];
  const definition = DIFFERENCE_UNITS[unit];
  const inUnit = (each: number): number => each / definition.size;
  const decimals = decimalsFor([value, low, high].map(inUnit), definition);
  const longText = (each: number): string | null =>
    unit === "seconds" ? hoursAndMinutes(inUnit(each)) : null;
  const textOf = (each: number): string =>
    longText(each) ?? amountText(inUnit(each), decimals, definition);
  const isLong = longText(low) !== null || longText(high) !== null;
  const ends = [low, high].map((end) =>
    isLong ? textOf(end) : figureOf(inUnit(end), decimals),
  );
  return {
    text: textOf(value),
    intervalText: `${ends.join(" to ")}${isLong ? "" : ` ${definition.several}`}`,
  };
}

const WITHIN_THE_NIGHT = " in the night";

export function sideAtMoment(
  key: StatisticSeriesKey,
  { value }: Pick<Difference, "value">,
  momentText: string,
): string {
  const side = SERIES_WORDING[key][value > 0 ? "high" : "low"];
  return `${side.replace(WITHIN_THE_NIGHT, "")} ${momentText}`;
}

export function sideOfDifference(
  key: StatisticSeriesKey,
  { value }: Pick<Difference, "value">,
): string {
  return SERIES_WORDING[key][value > 0 ? "high" : "low"];
}

export function listed(texts: readonly string[]): string {
  return texts.length < 2
    ? texts.join("")
    : `${texts.slice(0, -1).join(", ")} and ${texts.at(-1) ?? ""}`;
}
