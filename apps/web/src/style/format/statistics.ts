import {
  formatDistance,
  formatDuration,
  formatHeartRate,
  formatSteps,
  formatVolume,
} from "./quantities";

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

function withOneDecimal(value: number): string {
  return String(Math.round(value * ONE_DECIMAL) / ONE_DECIMAL);
}

function counted(value: number, one: string, several: string): string {
  const shown = withOneDecimal(value);
  return `${shown} ${shown === "1" ? one : several}`;
}

function hoursAndMinutes(seconds: number): string {
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
  const rest = String(minutes % MINUTES_PER_HOUR).padStart(2, "0");
  return `${String(Math.floor(minutes / MINUTES_PER_HOUR))}:${rest}`;
}

export function formatStatistic(value: number, unit: StatisticUnit): string {
  switch (unit) {
    case "kilograms":
      return `${withOneDecimal(value)} kg`;
    case "score":
      return String(Math.round(value));
    case "seconds":
      return formatDuration(value);
    case "steps":
      return formatSteps(value);
    case "metres":
      return formatDistance(value);
    case "beatsPerMinute":
      return formatHeartRate(value);
    case "drinks":
      return counted(value, "drink", "drinks");
    case "cups":
      return counted(value, "cup", "cups");
    case "millilitres":
      return formatVolume(value);
    case "outings":
      return counted(value, "outing", "outings");
    case "outOfFive":
      return `${withOneDecimal(value)} / ${String(HIGHEST_SCORE)}`;
    case "sets":
      return counted(value, "set", "sets");
    case "pages":
      return counted(value, "page", "pages");
    case "words":
      return counted(value, "word", "words");
  }
}

export function formatStatisticAverage(
  value: number,
  unit: StatisticUnit,
): string {
  switch (unit) {
    case "score":
      return withOneDecimal(value);
    case "beatsPerMinute":
      return `${withOneDecimal(value)} bpm`;
    default:
      return formatStatistic(value, unit);
  }
}

function unitOf(text: string): string {
  return text.slice(text.indexOf(" ") + 1).replace(/s$/, "");
}

export function formatStatisticRange(
  lowest: number,
  highest: number,
  unit: StatisticUnit,
): string {
  const from = formatStatistic(lowest, unit);
  const to = formatStatistic(highest, unit);
  if (from === to) {
    return from;
  }
  const sharesUnit = unit !== "seconds" && unitOf(from) === unitOf(to);
  return `${sharesUnit ? (from.split(" ")[0] ?? from) : from} to ${to}`;
}

export function formatShortStatistic(
  value: number,
  unit: StatisticUnit,
): string {
  switch (unit) {
    case "score":
    case "beatsPerMinute":
      return String(Math.round(value));
    case "seconds":
      return hoursAndMinutes(value);
    case "steps":
      return formatSteps(value).split(" ")[0] ?? "";
    case "metres":
      return withOneDecimal(value / METRES_PER_KILOMETRE);
    case "millilitres":
      return withOneDecimal(value / MILLILITRES_PER_LITRE);
    default:
      return withOneDecimal(value);
  }
}

export const STATISTIC_UNIT_LABELS: Readonly<Record<StatisticUnit, string>> = {
  kilograms: "kg",
  score: "out of 100",
  seconds: "hours",
  steps: "steps",
  metres: "km",
  beatsPerMinute: "bpm",
  drinks: "drinks",
  cups: "cups",
  millilitres: "L",
  outings: "outings",
  outOfFive: "out of 5",
  sets: "sets",
  pages: "pages",
  words: "words",
};
