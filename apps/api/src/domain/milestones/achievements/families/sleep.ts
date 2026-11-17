import type { GarminSleep } from "../../../garmin/garmin-records.js";
import { isPlausibleNight } from "../../../insights/garmin-series.js";
import { type FamilyRule, NO_PARAMETERS, counted } from "../family-rule.js";
import type { AchievementHistory } from "../history.js";
import {
  type ParameterRules,
  type Parameters,
  numberOf,
} from "../parameters.js";
import { countOf, longestStretchOfDays, runningBest } from "../series.js";

const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_MINUTE = 60;
const DEEP_SLEEP_DEFAULT_MINUTES = 90;

const NIGHT_PARAMETERS: ParameterRules = {
  minHours: { kind: "number", minimum: 0 },
  minScore: { kind: "number", minimum: 0 },
};

function nightsMeeting(
  history: AchievementHistory,
  parameters: Parameters,
): readonly GarminSleep[] {
  const minHours = numberOf(parameters, "minHours");
  const minScore = numberOf(parameters, "minScore");
  return history.sleeps.filter(
    (sleep) =>
      (minHours === null ||
        (isPlausibleNight(sleep) &&
          (sleep.totalSeconds ?? 0) >= minHours * SECONDS_PER_HOUR)) &&
      (minScore === null || (sleep.score ?? 0) >= minScore) &&
      (sleep.totalSeconds !== null || sleep.score !== null),
  );
}

export const nights: FamilyRule = {
  parameters: NIGHT_PARAMETERS,
  unit: () => counted("night"),
  series: (history, parameters) =>
    countOf(nightsMeeting(history, parameters).map((sleep) => sleep.date)),
};

export const nightsInARow: FamilyRule = {
  parameters: NIGHT_PARAMETERS,
  unit: () => counted("night in a row", "nights in a row"),
  series: (history, parameters) =>
    longestStretchOfDays(
      nightsMeeting(history, parameters).map((sleep) => sleep.date),
    ),
};

export const bestSleepScore: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("point"),
  series: (history) =>
    runningBest(
      history.sleeps.flatMap((sleep) =>
        sleep.score === null ? [] : [{ date: sleep.date, amount: sleep.score }],
      ),
    ),
};

export const deepSleep: FamilyRule = {
  parameters: { minMinutes: { kind: "number", minimum: 1 } },
  unit: () => counted("night"),
  series: (history, parameters) => {
    const minSeconds =
      (numberOf(parameters, "minMinutes") ?? DEEP_SLEEP_DEFAULT_MINUTES) *
      SECONDS_PER_MINUTE;
    return countOf(
      history.sleeps
        .filter((sleep) => (sleep.deepSeconds ?? 0) >= minSeconds)
        .map((sleep) => sleep.date),
    );
  },
};
