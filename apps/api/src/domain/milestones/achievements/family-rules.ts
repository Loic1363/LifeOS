import type { AchievementFamily } from "./achievement.js";
import {
  alcoholFreeDays,
  alcoholFreeDaysInARow,
  alcoholFreePeriods,
  waterDays,
} from "./families/drinks.js";
import {
  bestSet,
  gymSessions,
  loadLifted,
  repetitions,
} from "./families/gym.js";
import {
  booksFinished,
  episodes,
  learningDaysInARow,
  pagesRead,
  seasonsWatched,
  wordsFromOneSource,
  wordsLearned,
} from "./families/learning.js";
import {
  bestEvolutionScore,
  daysLogged,
  daysLoggedInARow,
} from "./families/logging.js";
import {
  longestRun,
  runningBestPeriod,
  runningClimb,
  runningDistance,
  runs,
} from "./families/running.js";
import {
  planGoalsReached,
  planOccurrencesDone,
  planOccurrencesInARow,
} from "./families/plans.js";
import {
  bestSleepScore,
  deepSleep,
  nights,
  nightsInARow,
} from "./families/sleep.js";
import {
  outings,
  outingsInAPeriod,
  outingsWithOnePerson,
  peopleSeen,
} from "./families/social.js";
import {
  weeksAtTarget,
  weeksAtTargetInARow,
} from "./families/weekly-targets.js";
import { kilogramsLost, weighIns, weighInsInARow } from "./families/weight.js";
import type { FamilyRule } from "./family-rule.js";

export const FAMILY_RULES: Readonly<Record<AchievementFamily, FamilyRule>> = {
  "running-distance": runningDistance,
  "longest-run": longestRun,
  runs,
  "running-best-period": runningBestPeriod,
  "running-climb": runningClimb,
  nights,
  "nights-in-a-row": nightsInARow,
  "best-sleep-score": bestSleepScore,
  "deep-sleep": deepSleep,
  "kilograms-lost": kilogramsLost,
  "weigh-ins": weighIns,
  "weigh-ins-in-a-row": weighInsInARow,
  "gym-sessions": gymSessions,
  "load-lifted": loadLifted,
  repetitions,
  "best-set": bestSet,
  episodes,
  "pages-read": pagesRead,
  "words-learned": wordsLearned,
  "books-finished": booksFinished,
  "words-from-one-source": wordsFromOneSource,
  "seasons-watched": seasonsWatched,
  "learning-days-in-a-row": learningDaysInARow,
  outings,
  "people-seen": peopleSeen,
  "outings-in-a-period": outingsInAPeriod,
  "outings-with-one-person": outingsWithOnePerson,
  "alcohol-free-days": alcoholFreeDays,
  "alcohol-free-days-in-a-row": alcoholFreeDaysInARow,
  "alcohol-free-periods": alcoholFreePeriods,
  "water-days": waterDays,
  "days-logged": daysLogged,
  "days-logged-in-a-row": daysLoggedInARow,
  "best-evolution-score": bestEvolutionScore,
  "weeks-at-target": weeksAtTarget,
  "weeks-at-target-in-a-row": weeksAtTargetInARow,
  "plan-occurrences-done": planOccurrencesDone,
  "plan-occurrences-in-a-row": planOccurrencesInARow,
  "plan-goals-reached": planGoalsReached,
};
