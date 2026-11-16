import { roundTo } from "../numbers/rounding.js";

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
const THOUSANDS_GROUP = /\B(?=(\d{3})+(?!\d))/g;

function grouped(value: number): string {
  const [whole = "0", decimals] = String(Math.abs(value)).split(".");
  const groupedWhole = whole.replace(THOUSANDS_GROUP, ",");
  return decimals === undefined ? groupedWhole : `${groupedWhole}.${decimals}`;
}

function counted(
  value: number,
  decimals: number,
  one: string,
  several: string,
): ValueText {
  const shown = roundTo(value, decimals);
  return { figure: grouped(shown), unit: ` ${shown === 1 ? one : several}` };
}

function alone(figure: string): ValueText {
  return { figure, unit: "" };
}

function durationText(seconds: number): string {
  const minutes = Math.round(Math.max(0, seconds) / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) {
    return `${String(rest)} min`;
  }
  return rest === 0
    ? `${String(hours)} h`
    : `${String(hours)} h ${String(rest)} min`;
}

function holdText(seconds: number): string {
  const whole = Math.round(Math.max(0, seconds));
  return whole < SECONDS_PER_MINUTE
    ? `${String(whole)} s`
    : `${String(Math.floor(whole / SECONDS_PER_MINUTE))} min ${String(whole % SECONDS_PER_MINUTE).padStart(2, "0")} s`;
}

function distanceText(metres: number): ValueText {
  const wholeMetres = roundTo(metres, 0);
  return wholeMetres < METRES_PER_KILOMETRE
    ? { figure: String(wholeMetres), unit: " m" }
    : {
        figure: String(roundTo(metres / METRES_PER_KILOMETRE, 1)),
        unit: " km",
      };
}

function volumeText(millilitres: number): ValueText {
  return millilitres < MILLILITRES_PER_LITRE
    ? {
        figure: String(roundTo(millilitres / MILLILITRES_PER_CENTILITRE, 1)),
        unit: " cl",
      }
    : {
        figure: String(roundTo(millilitres / MILLILITRES_PER_LITRE, 2)),
        unit: " L",
      };
}

export function valueText(value: number, unit: InsightUnit): ValueText {
  switch (unit) {
    case "score":
      return alone(String(roundTo(value, 0)));
    case "duration":
      return alone(durationText(value));
    case "steps":
      return counted(value, 0, "step", "steps");
    case "distance":
      return distanceText(value);
    case "heartRate":
      return { figure: String(roundTo(value, 0)), unit: " bpm" };
    case "drinks":
      return counted(value, 1, "drink", "drinks");
    case "days":
      return counted(value, 1, "day", "days");
    case "kilocalories":
      return { figure: grouped(roundTo(value, 0)), unit: " kcal" };
    case "volume":
      return volumeText(value);
    case "cups":
      return counted(value, 1, "cup", "cups");
    case "weight":
      return { figure: String(roundTo(value, 2)), unit: " kg" };
    case "load":
      return { figure: grouped(roundTo(value, 2)), unit: " kg" };
    case "reps":
      return counted(value, 0, "rep", "reps");
    case "hold":
      return alone(holdText(value));
  }
}

export function averageText(value: number, unit: InsightUnit): ValueText {
  if (unit === "weight") {
    return { figure: String(roundTo(value, 1)), unit: " kg" };
  }
  if (unit === "load") {
    return { figure: grouped(roundTo(value, 0)), unit: " kg" };
  }
  return valueText(value, unit);
}

export function formatInsightValue(value: number, unit: InsightUnit): string {
  const text = valueText(value, unit);
  return `${text.figure}${text.unit}`;
}
