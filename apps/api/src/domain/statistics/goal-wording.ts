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
import { roundTo } from "../numbers/rounding.js";
import { countText } from "./series-wording.js";
import type { StatisticSeriesKey } from "./statistic-series.js";

interface TargetWords {
  readonly one: string;
  readonly several: string;
}

const GYM: TargetWords = { one: "gym session", several: "gym sessions" };
const EPISODES: TargetWords = {
  one: "English episode",
  several: "English episodes",
};
const PAGES: TargetWords = { one: "page", several: "pages" };
const DRINKS: TargetWords = { one: "drink", several: "drinks" };
const KILOMETRES: TargetWords = { one: "km", several: "km" };

const WEEKLY_TARGET_OF_SERIES: Partial<
  Record<
    StatisticSeriesKey,
    { readonly key: WeeklyTargetKey; readonly words: TargetWords }
  >
> = {
  gymSets: { key: "gym", words: GYM },
  englishTime: { key: "englishEpisodes", words: EPISODES },
  pagesRead: { key: "reading", words: PAGES },
  runningDistance: { key: "running", words: KILOMETRES },
};

function weeklyTarget(target: number, { one, several }: TargetWords): string {
  return `Your weekly target: ${countText(target, one, several)}.`;
}

export function goalSentence(
  key: StatisticSeriesKey,
  goals: Goals,
): string | null {
  switch (key) {
    case "alcoholicDrinks":
      return `Your weekly maximum: ${countText(goals.weeklyDrinkLimit ?? WEEKLY_DRINK_LIMIT_DEFAULT, DRINKS.one, DRINKS.several)}.`;
    case "gymSets":
      return weeklyTarget(
        goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT,
        GYM,
      );
    case "englishTime":
      return weeklyTarget(
        goals.weeklyEnglishEpisodes ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
        EPISODES,
      );
    case "pagesRead":
      return weeklyTarget(
        goals.weeklyPagesRead ?? WEEKLY_PAGES_READ_DEFAULT,
        PAGES,
      );
    case "newWords":
      return weeklyTarget(goals.weeklyNewSenses ?? WEEKLY_NEW_SENSES_DEFAULT, {
        one: "new word",
        several: "new words",
      });
    case "outings":
      return weeklyTarget(goals.weeklyOutings ?? WEEKLY_OUTINGS_DEFAULT, {
        one: "outing",
        several: "outings",
      });
    case "runningDistance":
      return goals.weeklyRunningKm === null || goals.weeklyRunningKm <= 0
        ? null
        : weeklyTarget(goals.weeklyRunningKm, KILOMETRES);
    case "weight":
      return goals.targetWeightKg === null
        ? null
        : `Your target weight: ${String(goals.targetWeightKg)} kg.`;
    default:
      return null;
  }
}

export function weekSoFarSentence(
  key: StatisticSeriesKey,
  { targets, drinks }: Pick<WeeklyTargets, "targets" | "drinks">,
): string | null {
  if (key === "alcoholicDrinks") {
    return `This week so far: ${String(drinks.count)} of ${countText(drinks.limit, DRINKS.one, DRINKS.several)} at most.`;
  }
  const weekly = WEEKLY_TARGET_OF_SERIES[key];
  const target = targets.find((each) => each.key === weekly?.key);
  return weekly === undefined || target === undefined
    ? null
    : `This week so far: ${String(roundTo(target.amount, 1))} of ${countText(target.target, weekly.words.one, weekly.words.several)}.`;
}
