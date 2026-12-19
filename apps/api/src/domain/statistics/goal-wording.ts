import {
  type Goals,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
} from "../goals/goals.js";
import type {
  WeeklyTargetKey,
  WeeklyTargets,
} from "../goals/weekly-targets.js";
import type { Language } from "../language/language.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import { type TargetNoun, statisticsWordsOf } from "./statistics-words.js";

const WEEKLY_TARGET_OF_SERIES: Partial<
  Record<
    StatisticSeriesKey,
    { readonly key: WeeklyTargetKey; readonly noun: TargetNoun }
  >
> = {
  gymSets: { key: "gym", noun: "gymSession" },
  englishTime: { key: "englishEpisodes", noun: "englishEpisode" },
  pagesRead: { key: "reading", noun: "page" },
  runningDistance: { key: "running", noun: "kilometre" },
};

export function goalSentence(
  key: StatisticSeriesKey,
  goals: Goals,
  language: Language,
): string | null {
  const { weeklyTarget, weeklyMaximum, targetWeight } =
    statisticsWordsOf(language);
  switch (key) {
    case "alcoholicDrinks":
      return weeklyMaximum(
        goals.weeklyDrinkLimit ?? WEEKLY_DRINK_LIMIT_DEFAULT,
      );
    case "gymSets":
      return weeklyTarget(
        goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT,
        "gymSession",
      );
    case "englishTime":
      return weeklyTarget(
        goals.weeklyEnglishEpisodes ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
        "englishEpisode",
      );
    case "pagesRead":
      return weeklyTarget(
        goals.weeklyPagesRead ?? WEEKLY_PAGES_READ_DEFAULT,
        "page",
      );
    case "newWords":
      return weeklyTarget(
        goals.weeklyNewSenses ?? WEEKLY_NEW_SENSES_DEFAULT,
        "newWord",
      );
    case "outings":
      return weeklyTarget(
        goals.weeklyOutings ?? WEEKLY_OUTINGS_DEFAULT,
        "outing",
      );
    case "runningDistance":
      return goals.weeklyRunningKm === null || goals.weeklyRunningKm <= 0
        ? null
        : weeklyTarget(goals.weeklyRunningKm, "kilometre");
    case "weight":
      return goals.targetWeightKg === null
        ? null
        : targetWeight(goals.targetWeightKg);
    default:
      return null;
  }
}

export function weekSoFarSentence(
  key: StatisticSeriesKey,
  { targets, drinks }: Pick<WeeklyTargets, "targets" | "drinks">,
  language: Language,
): string | null {
  const { weekSoFar, weekSoFarAtMost } = statisticsWordsOf(language);
  if (key === "alcoholicDrinks") {
    return weekSoFarAtMost(drinks.count, drinks.limit);
  }
  const weekly = WEEKLY_TARGET_OF_SERIES[key];
  const target = targets.find((each) => each.key === weekly?.key);
  return weekly === undefined || target === undefined
    ? null
    : weekSoFar(target.amount, target.target, weekly.noun);
}
