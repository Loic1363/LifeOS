import type { Language } from "../language/language.js";
import { toolsOf } from "../language/language-tools.js";
import { roundTo } from "../numbers/rounding.js";
import { type CountedUnit, insightWordsOf } from "./insight-words.js";

export const INSIGHT_UNITS = [
  "score",
  "duration",
  "steps",
  "distance",
  "heartRate",
  "drinks",
  "days",
  "kilocalories",
  "volume",
  "cups",
  "weight",
  "load",
  "reps",
  "hold",
] as const;

export type InsightUnit = (typeof INSIGHT_UNITS)[number];

export interface ValueText {
  readonly figure: string;
  readonly unit: string;
}

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const METRES_PER_KILOMETRE = 1000;
const MILLILITRES_PER_CENTILITRE = 10;
const MILLILITRES_PER_LITRE = 1000;

function alone(figure: string): ValueText {
  return { figure, unit: "" };
}

function durationText(seconds: number, space: string): string {
  const minutes = Math.round(Math.max(0, seconds) / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) {
    return `${String(rest)}${space}min`;
  }
  return rest === 0
    ? `${String(hours)}${space}h`
    : [String(hours), "h", String(rest), "min"].join(space);
}

function holdText(seconds: number, space: string): string {
  const whole = Math.round(Math.max(0, seconds));
  return whole < SECONDS_PER_MINUTE
    ? `${String(whole)}${space}s`
    : [
        String(Math.floor(whole / SECONDS_PER_MINUTE)),
        "min",
        String(whole % SECONDS_PER_MINUTE).padStart(2, "0"),
        "s",
      ].join(space);
}

export function valueText(
  value: number,
  unit: InsightUnit,
  language: Language,
): ValueText {
  const { figure, grouped, nounFor, unitSpace } = toolsOf(language);
  const { units } = insightWordsOf(language);
  const measured = (amount: number, symbol: string): ValueText => ({
    figure: figure(amount),
    unit: `${unitSpace}${symbol}`,
  });
  const counted = (decimals: number, counts: CountedUnit): ValueText => {
    const shown = roundTo(value, decimals);
    return {
      figure: grouped(Math.abs(shown)),
      unit: ` ${nounFor(shown, units[counts])}`,
    };
  };
  switch (unit) {
    case "score":
      return alone(figure(roundTo(value, 0)));
    case "duration":
      return alone(durationText(value, unitSpace));
    case "steps":
      return counted(0, "step");
    case "distance":
      return roundTo(value, 0) < METRES_PER_KILOMETRE
        ? measured(roundTo(value, 0), "m")
        : measured(roundTo(value / METRES_PER_KILOMETRE, 1), "km");
    case "heartRate":
      return measured(roundTo(value, 0), "bpm");
    case "drinks":
      return counted(1, "drink");
    case "days":
      return counted(1, "day");
    case "kilocalories":
      return {
        figure: grouped(roundTo(value, 0)),
        unit: `${unitSpace}kcal`,
      };
    case "volume":
      return value < MILLILITRES_PER_LITRE
        ? measured(roundTo(value / MILLILITRES_PER_CENTILITRE, 1), "cl")
        : measured(roundTo(value / MILLILITRES_PER_LITRE, 2), "L");
    case "cups":
      return counted(1, "cup");
    case "weight":
      return measured(roundTo(value, 2), "kg");
    case "load":
      return { figure: grouped(roundTo(value, 2)), unit: `${unitSpace}kg` };
    case "reps":
      return counted(0, "rep");
    case "hold":
      return alone(holdText(value, unitSpace));
  }
}

const AVERAGE_DECIMALS: Partial<Record<InsightUnit, number>> = {
  weight: 1,
  load: 0,
};

export function averageText(
  value: number,
  unit: InsightUnit,
  language: Language,
): ValueText {
  const decimals = AVERAGE_DECIMALS[unit];
  return valueText(
    decimals === undefined ? value : roundTo(value, decimals),
    unit,
    language,
  );
}

export function formatInsightValue(
  value: number,
  unit: InsightUnit,
  language: Language,
): string {
  const text = valueText(value, unit, language);
  return `${text.figure}${text.unit}`;
}
