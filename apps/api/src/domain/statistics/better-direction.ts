import type { Goals } from "../goals/goals.js";
import type { SeriesSide } from "./statistics-words.js";
import type { StatisticSeriesKey } from "./statistic-series.js";

const USUALLY_BETTER: Readonly<Record<StatisticSeriesKey, SeriesSide | null>> =
  {
    weight: "low",
    sleepScore: "high",
    sleepDuration: "high",
    deepSleep: "high",
    lightSleep: "high",
    remSleep: "high",
    awakeTime: "low",
    steps: "high",
    runningDistance: "high",
    restingHeartRate: "low",
    stress: "low",
    bodyBattery: "high",
    alcoholicDrinks: "low",
    coffee: null,
    water: null,
    outings: null,
    mood: "high",
    energy: "high",
    gymSets: "high",
    englishTime: "high",
    pagesRead: "high",
    newWords: "high",
  };

type DirectingGoals = Pick<
  Goals,
  "targetWeightKg" | "weeklyWeightChangeKg" | "weeklyOutings"
>;

function sideOf(change: number): SeriesSide | null {
  if (change === 0) {
    return null;
  }
  return change > 0 ? "high" : "low";
}

function weightSide(
  { targetWeightKg, weeklyWeightChangeKg }: DirectingGoals,
  from: number | null,
): SeriesSide | null {
  if (targetWeightKg !== null && from !== null) {
    return sideOf(targetWeightKg - from);
  }
  return weeklyWeightChangeKg === null
    ? USUALLY_BETTER.weight
    : sideOf(weeklyWeightChangeKg);
}

export function betterSide(
  key: StatisticSeriesKey,
  goals: DirectingGoals,
  from: number | null,
): SeriesSide | null {
  if (key === "weight") {
    return weightSide(goals, from);
  }
  if (key === "outings" && goals.weeklyOutings !== null) {
    return "high";
  }
  return USUALLY_BETTER[key];
}
