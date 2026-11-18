import type { CalendarDate } from "../../../calendar/calendar-date.js";
import {
  BUILT_IN_EXERCISES,
  type Exercise,
  exercisesById,
} from "../../../gym/exercise.js";
import { sessionDays, setsPerDay } from "../../../gym/gym-session.js";
import {
  holdSecondsOf,
  loadKgOf,
  repetitionsOf,
} from "../../../gym/set-amounts.js";
import type { WorkoutSet } from "../../../gym/workout.js";
import { type FamilyRule, counted, measuredIn } from "../family-rule.js";
import type { AchievementHistory } from "../history.js";
import {
  DAY_FILTER_RULES,
  type ParameterRule,
  type ParameterRules,
  type Parameters,
  dayFilterOf,
  flagOf,
  textOf,
  textsOf,
} from "../parameters.js";
import {
  bestGroupTotal,
  countOf,
  runningBest,
  runningTotal,
} from "../series.js";
import { formatCalendarDate } from "../../../calendar/calendar-date.js";

const SET_MEASURES = ["repetitions", "seconds"] as const;

const EXERCISE_KEYS = BUILT_IN_EXERCISES.map((exercise) => exercise.key);

const EXERCISE_PARAMETER: ParameterRule = {
  kind: "choice",
  options: EXERCISE_KEYS,
};

const EXERCISES_PARAMETER: ParameterRule = {
  kind: "choices",
  options: EXERCISE_KEYS,
};

export const EXERCISE_PARAMETERS: ParameterRules = {
  exercise: EXERCISE_PARAMETER,
  exercises: EXERCISES_PARAMETER,
};

export function exerciseKeysOf(
  parameters: Parameters,
): readonly string[] | null {
  const one = textOf(parameters, "exercise");
  const several = textsOf(parameters, "exercises") ?? [];
  const keys = one === null ? several : [one, ...several];
  return keys.length === 0 ? null : keys;
}

interface DatedSet {
  readonly date: CalendarDate;
  readonly exercise: Exercise;
  readonly set: WorkoutSet;
}

function setsOf(
  history: AchievementHistory,
  parameters: Parameters,
): readonly DatedSet[] {
  const exercises = exercisesById(history.exercises);
  const keys = exerciseKeysOf(parameters);
  return history.workouts.flatMap((workout) =>
    workout.sets.flatMap((set) => {
      const exercise = exercises.get(set.exerciseId);
      return exercise === undefined ||
        (keys !== null &&
          (exercise.builtInKey === null || !keys.includes(exercise.builtInKey)))
        ? []
        : [{ date: workout.day, exercise, set }];
    }),
  );
}

export const gymSessions: FamilyRule = {
  parameters: DAY_FILTER_RULES,
  unit: () => counted("session"),
  series: (history, parameters) =>
    countOf(
      sessionDays(setsPerDay(history.workouts)).filter(dayFilterOf(parameters)),
    ),
};

export const loadLifted: FamilyRule = {
  parameters: { inOneSession: { kind: "flag" } },
  unit: () => measuredIn("kg", 0),
  series: (history, parameters) => {
    const loads = setsOf(history, {}).map(({ date, exercise, set }) => ({
      date,
      group: formatCalendarDate(date),
      amount: loadKgOf(exercise, set),
    }));
    return flagOf(parameters, "inOneSession")
      ? bestGroupTotal(loads)
      : runningTotal(loads);
  },
};

export const repetitions: FamilyRule = {
  parameters: EXERCISE_PARAMETERS,
  unit: () => counted("repetition"),
  series: (history, parameters) =>
    runningTotal(
      setsOf(history, parameters).map(({ date, exercise, set }) => ({
        date,
        amount: repetitionsOf(exercise, set),
      })),
    ),
};

export const bestSet: FamilyRule = {
  parameters: {
    ...EXERCISE_PARAMETERS,
    measure: { kind: "choice", options: SET_MEASURES },
  },
  unit: (parameters) =>
    textOf(parameters, "measure") === "seconds"
      ? counted("second")
      : counted("repetition"),
  series: (history, parameters) => {
    const inSeconds = textOf(parameters, "measure") === "seconds";
    return runningBest(
      setsOf(history, parameters).map(({ date, exercise, set }) => ({
        date,
        amount: inSeconds
          ? holdSecondsOf(exercise, set)
          : repetitionsOf(exercise, set),
      })),
    );
  },
};
