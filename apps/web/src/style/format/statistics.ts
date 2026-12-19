import type { Noun } from "../../language";
import { ENGLISH, type FormatContext } from "./format-context";
import { quantityFormats, type QuantityParts } from "./quantities";

export type StatisticUnit =
  | "kilograms"
  | "score"
  | "seconds"
  | "steps"
  | "metres"
  | "beatsPerMinute"
  | "drinks"
  | "cups"
  | "millilitres"
  | "outings"
  | "outOfFive"
  | "sets"
  | "pages"
  | "words";

const ONE_DECIMAL = 10;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const METRES_PER_KILOMETRE = 1000;
const MILLILITRES_PER_LITRE = 1000;
const HIGHEST_SCORE = 5;

export function statisticFormats(
  context: Pick<FormatContext, "tools" | "words">,
) {
  const { tools, words } = context;
  const {
    distanceParts,
    formatDuration,
    heartRateParts,
    stepsParts,
    volumeParts,
  } = quantityFormats(context);
  const STATISTIC_UNIT_LABELS: Readonly<Record<StatisticUnit, string>> =
    words.statistics.unitLabels;

  function withOneDecimal(value: number): string {
    return tools.figure(Math.round(value * ONE_DECIMAL) / ONE_DECIMAL);
  }

  function countedParts(value: number, noun: Noun): QuantityParts {
    const shown = Math.round(value * ONE_DECIMAL) / ONE_DECIMAL;
    return { value: tools.figure(shown), unit: tools.nounFor(shown, noun) };
  }

  function hoursAndMinutes(seconds: number): string {
    const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
    const rest = String(minutes % MINUTES_PER_HOUR).padStart(2, "0");
    return `${String(Math.floor(minutes / MINUTES_PER_HOUR))}:${rest}`;
  }

  function joined({ value, unit }: QuantityParts): string {
    return unit === "" ? value : `${value}${tools.unitSpace}${unit}`;
  }

  function statisticParts(value: number, unit: StatisticUnit): QuantityParts {
    const { nouns } = words;
    switch (unit) {
      case "kilograms":
        return { value: withOneDecimal(value), unit: "kg" };
      case "score":
        return { value: tools.figure(Math.round(value)), unit: "" };
      case "seconds":
        return { value: formatDuration(value), unit: "" };
      case "steps":
        return stepsParts(value);
      case "metres":
        return distanceParts(value);
      case "beatsPerMinute":
        return heartRateParts(value);
      case "drinks":
        return countedParts(value, nouns.drink);
      case "cups":
        return countedParts(value, nouns.cup);
      case "millilitres":
        return volumeParts(value);
      case "outings":
        return countedParts(value, nouns.outing);
      case "outOfFive":
        return {
          value: withOneDecimal(value),
          unit: `/${tools.unitSpace}${String(HIGHEST_SCORE)}`,
        };
      case "sets":
        return countedParts(value, nouns.set);
      case "pages":
        return countedParts(value, nouns.page);
      case "words":
        return countedParts(value, nouns.word);
    }
  }

  function unitFamilyOf(value: number, unit: StatisticUnit): string {
    const shown = statisticParts(value, unit).unit;
    const noun = Object.values(words.nouns).find(
      ({ one, several }) => one === shown || several === shown,
    );
    return noun?.several ?? shown;
  }

  function formatStatistic(value: number, unit: StatisticUnit): string {
    return joined(statisticParts(value, unit));
  }

  function formatStatisticAverage(value: number, unit: StatisticUnit): string {
    switch (unit) {
      case "score":
        return withOneDecimal(value);
      case "beatsPerMinute":
        return joined({ value: withOneDecimal(value), unit: "bpm" });
      default:
        return formatStatistic(value, unit);
    }
  }

  function formatStatisticRange(
    lowest: number,
    highest: number,
    unit: StatisticUnit,
  ): string {
    const from = formatStatistic(lowest, unit);
    const to = formatStatistic(highest, unit);
    if (from === to) {
      return from;
    }
    const sharesUnit =
      unit !== "seconds" &&
      unitFamilyOf(lowest, unit) === unitFamilyOf(highest, unit);
    return words.span(
      sharesUnit ? statisticParts(lowest, unit).value : from,
      to,
    );
  }

  function formatShortStatistic(value: number, unit: StatisticUnit): string {
    switch (unit) {
      case "score":
      case "beatsPerMinute":
        return tools.figure(Math.round(value));
      case "seconds":
        return hoursAndMinutes(value);
      case "steps":
        return stepsParts(value).value;
      case "metres":
        return withOneDecimal(value / METRES_PER_KILOMETRE);
      case "millilitres":
        return withOneDecimal(value / MILLILITRES_PER_LITRE);
      default:
        return withOneDecimal(value);
    }
  }

  return {
    formatStatistic,
    formatStatisticAverage,
    formatStatisticRange,
    formatShortStatistic,
    STATISTIC_UNIT_LABELS,
  };
}

export const {
  formatStatistic,
  formatStatisticAverage,
  formatStatisticRange,
  formatShortStatistic,
  STATISTIC_UNIT_LABELS,
} = statisticFormats(ENGLISH);
