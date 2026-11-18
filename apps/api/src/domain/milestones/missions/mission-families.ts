import type { CalendarDate } from "../../calendar/calendar-date.js";
import { type DayLog, isLogged } from "../../day/day-log.js";
import { volumeMlByType } from "../../day/day-totals.js";
import { isAlcoholFree } from "../../day/drink-statistics.js";
import type { GarminSleep } from "../../garmin/garmin-records.js";
import { activityDate } from "../../garmin/running-distance.js";
import { isRun } from "../../garmin/runs.js";
import { type Exercise, exercisesById } from "../../gym/exercise.js";
import { sessionsBetween, setsPerDay } from "../../gym/gym-session.js";
import { holdSecondsOf, repetitionsOf } from "../../gym/set-amounts.js";
import type { WorkoutSet } from "../../gym/workout.js";
import { isPlausibleNight } from "../../insights/garmin-series.js";
import { withPagesRead } from "../../learning/reading-progress.js";
import { sightingsOf } from "../../learning/vocabulary.js";
import {
  EXERCISE_PARAMETERS,
  exerciseKeysOf,
} from "../achievements/families/gym.js";
import { earliestOf } from "../achievements/history.js";
import {
  type ParameterRules,
  type Parameters,
  numberOf,
  textOf,
} from "../achievements/parameters.js";
import type { LifeHistory } from "../life-history.js";
import type { MissionFamily } from "./mission.js";
import { type DateWindow, isWithin } from "./mission-period.js";

export interface MissionFamilyRule {
  readonly parameters: ParameterRules;
  readonly decimals: number;
  readonly value: (
    history: LifeHistory,
    parameters: Parameters,
    window: DateWindow,
  ) => number;
}

export const DAY_CONTENTS = ["weight", "mood", "full"] as const;

const NO_PARAMETERS: ParameterRules = {};
const METRES_PER_KILOMETRE = 1000;
const MILLILITRES_PER_LITRE = 1000;
const SECONDS_PER_HOUR = 3600;
const WATER_DAY_DEFAULT_LITRES = 2;
const WHOLE = 0;
const ONE_DECIMAL = 1;
const TWO_DECIMALS = 2;

function sum(amounts: readonly number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}

function daysIn(history: LifeHistory, window: DateWindow): readonly DayLog[] {
  return history.days.filter((day) => isWithin(day.date, window));
}

function setAmountsIn(
  history: LifeHistory,
  parameters: Parameters,
  window: DateWindow,
  amountOf: (exercise: Exercise, set: WorkoutSet) => number,
): number {
  const exercises = exercisesById(history.exercises);
  const keys = exerciseKeysOf(parameters);
  return sum(
    history.workouts
      .filter((workout) => isWithin(workout.day, window))
      .flatMap((workout) =>
        workout.sets.map((set) => {
          const exercise = exercises.get(set.exerciseId);
          return exercise === undefined ||
            (keys !== null &&
              (exercise.builtInKey === null ||
                !keys.includes(exercise.builtInKey)))
            ? 0
            : amountOf(exercise, set);
        }),
      ),
  );
}

function runKilometresIn(
  history: LifeHistory,
  window: DateWindow,
): readonly number[] {
  return history.activities
    .filter(
      (activity) =>
        isRun(activity.typeKey) && isWithin(activityDate(activity), window),
    )
    .map((run) => (run.distanceM ?? 0) / METRES_PER_KILOMETRE);
}

function isFullDay(day: DayLog): boolean {
  return (
    day.weightKg !== null &&
    day.mood !== null &&
    day.energy !== null &&
    day.drinks.length > 0
  );
}

function holdsContent(day: DayLog, content: string | null): boolean {
  switch (content) {
    case "weight":
      return day.weightKg !== null;
    case "mood":
      return day.mood !== null && day.energy !== null;
    case "full":
      return isFullDay(day);
    default:
      return isLogged(day);
  }
}

function meetsNight(sleep: GarminSleep, parameters: Parameters): boolean {
  const minHours = numberOf(parameters, "minHours");
  const minScore = numberOf(parameters, "minScore");
  return (
    (minHours === null ||
      (isPlausibleNight(sleep) &&
        (sleep.totalSeconds ?? 0) >= minHours * SECONDS_PER_HOUR)) &&
    (minScore === null || (sleep.score ?? 0) >= minScore) &&
    (sleep.totalSeconds !== null || sleep.score !== null)
  );
}

function firstSightingDays(history: LifeHistory): readonly CalendarDate[] {
  return history.words.flatMap((word) => {
    const first = earliestOf(sightingsOf(word).map((sighting) => sighting.day));
    return first === null ? [] : [first];
  });
}

export const MISSION_FAMILY_RULES: Readonly<
  Record<MissionFamily, MissionFamilyRule>
> = {
  repetitions: {
    parameters: EXERCISE_PARAMETERS,
    decimals: WHOLE,
    value: (history, parameters, window) =>
      setAmountsIn(history, parameters, window, repetitionsOf),
  },
  "hold-seconds": {
    parameters: EXERCISE_PARAMETERS,
    decimals: WHOLE,
    value: (history, parameters, window) =>
      setAmountsIn(history, parameters, window, holdSecondsOf),
  },
  "gym-sessions": {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      sessionsBetween(setsPerDay(history.workouts), window.from, window.to),
  },
  steps: {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      sum(
        history.summaries
          .filter((summary) => isWithin(summary.date, window))
          .map((summary) => summary.steps ?? 0),
      ),
  },
  runs: {
    parameters: { minKm: { kind: "number", minimum: 0 } },
    decimals: WHOLE,
    value: (history, parameters, window) => {
      const minKm = numberOf(parameters, "minKm") ?? 0;
      return runKilometresIn(history, window).filter(
        (kilometres) => kilometres >= minKm,
      ).length;
    },
  },
  "running-distance": {
    parameters: NO_PARAMETERS,
    decimals: ONE_DECIMAL,
    value: (history, _parameters, window) =>
      sum(runKilometresIn(history, window)),
  },
  episodes: {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      history.series
        .flatMap((series) => series.viewings)
        .filter(
          (viewing) =>
            viewing.audioLanguage === "english" &&
            isWithin(viewing.day, window),
        ).length,
  },
  "pages-read": {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      sum(
        history.books
          .flatMap((book) => withPagesRead(book.marks))
          .filter((entry) => isWithin(entry.day, window))
          .map((entry) => entry.pagesRead),
      ),
  },
  "new-words": {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      firstSightingDays(history).filter((day) => isWithin(day, window)).length,
  },
  outings: {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      sum(daysIn(history, window).map((day) => day.outings.length)),
  },
  "alcohol-free-days": {
    parameters: NO_PARAMETERS,
    decimals: WHOLE,
    value: (history, _parameters, window) =>
      daysIn(history, window).filter(isAlcoholFree).length,
  },
  "water-litres": {
    parameters: NO_PARAMETERS,
    decimals: TWO_DECIMALS,
    value: (history, _parameters, window) =>
      sum(
        daysIn(history, window).map(
          (day) => volumeMlByType(day.drinks).water / MILLILITRES_PER_LITRE,
        ),
      ),
  },
  "water-days": {
    parameters: { minLitres: { kind: "number", minimum: 0.1 } },
    decimals: WHOLE,
    value: (history, parameters, window) => {
      const minMl =
        (numberOf(parameters, "minLitres") ?? WATER_DAY_DEFAULT_LITRES) *
        MILLILITRES_PER_LITRE;
      return daysIn(history, window).filter(
        (day) => volumeMlByType(day.drinks).water >= minMl,
      ).length;
    },
  },
  "days-logged": {
    parameters: { with: { kind: "choice", options: DAY_CONTENTS } },
    decimals: WHOLE,
    value: (history, parameters, window) =>
      daysIn(history, window).filter((day) =>
        holdsContent(day, textOf(parameters, "with")),
      ).length,
  },
  nights: {
    parameters: {
      minHours: { kind: "number", minimum: 0 },
      minScore: { kind: "number", minimum: 0 },
    },
    decimals: WHOLE,
    value: (history, parameters, window) =>
      history.sleeps.filter(
        (sleep) =>
          isWithin(sleep.date, window) && meetsNight(sleep, parameters),
      ).length,
  },
};
