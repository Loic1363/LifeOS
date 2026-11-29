import {
  DRINK_TYPES,
  SCORE_MAX,
  type DayResponse,
  type DrinkType,
  type GarminActivity,
  type GymDayResponse,
  type GymWorkout,
  type LearningDayResponse,
  type Outing,
} from "@lifeos/contracts";
import { minuteOfDay, minuteOfLogDay, timeOfMinute } from "../../data";
import {
  formatCompany,
  formatCups,
  formatDistance,
  formatOutingCount,
  formatPace,
  formatScore,
  formatSetCount,
  formatTimeSpan,
  formatVolume,
  formatWorkoutCount,
  formatWorkoutDuration,
} from "../../style";
import { learningDayParts } from "../learning/library-view";

export const NO_ALCOHOL = "No alcohol";
export const UNNAMED_WORKOUT = "Workout";

export interface LogTexts {
  readonly value: string;
  readonly detail?: string;
}

const SEPARATOR = " · ";
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_DAY = 1440;
const LOCAL_TIME_START = 11;
const LOCAL_TIME_END = 16;

type AlcoholicDrinkType = keyof DayResponse["totals"]["alcoholicDrinksByType"];

type SoftDrinkType = Exclude<DrinkType, AlcoholicDrinkType>;

interface DrinkNoun {
  readonly one: string;
  readonly several: string;
}

const ALCOHOLIC_DRINK_NOUNS: Readonly<Record<AlcoholicDrinkType, DrinkNoun>> = {
  beer: { one: "beer", several: "beers" },
  wine: { one: "wine", several: "wines" },
  spirits: { one: "spirit", several: "spirits" },
};

const SOFT_DRINK_LABELS: Readonly<Record<SoftDrinkType, string>> = {
  water: "Water",
  coffee: "Coffee",
  soda: "Soda",
};

function isAlcoholicDrinkType(type: DrinkType): type is AlcoholicDrinkType {
  return type in ALCOHOLIC_DRINK_NOUNS;
}

const ALCOHOLIC_DRINK_TYPES = DRINK_TYPES.filter(isAlcoholicDrinkType);

const SOFT_DRINK_TYPES = DRINK_TYPES.filter(
  (type): type is SoftDrinkType => !isAlcoholicDrinkType(type),
);

function joined(parts: readonly (string | null)[]): string | undefined {
  const kept = parts.filter((part): part is string => part !== null);
  return kept.length === 0 ? undefined : kept.join(SEPARATOR);
}

function withDetail(value: string, detail: string | undefined): LogTexts {
  return detail === undefined ? { value } : { value, detail };
}

function timeOfLocal(localDateTime: string): string {
  return localDateTime.slice(LOCAL_TIME_START, LOCAL_TIME_END);
}

export function runSummary(runs: readonly GarminActivity[]): string {
  const distanceM = runs.reduce((sum, run) => sum + (run.distanceM ?? 0), 0);
  const timedRuns = runs.filter(
    (run) => run.durationSeconds !== null && (run.distanceM ?? 0) > 0,
  );
  const timedDistanceM = timedRuns.reduce(
    (sum, run) => sum + (run.distanceM ?? 0),
    0,
  );
  const seconds = timedRuns.reduce(
    (sum, run) => sum + (run.durationSeconds ?? 0),
    0,
  );
  const distance = formatDistance(distanceM);
  return timedDistanceM > 0
    ? `${distance}${SEPARATOR}${formatPace(seconds / (timedDistanceM / 1000))}`
    : distance;
}

function runEndMinute(run: GarminActivity): number | null {
  return run.durationSeconds === null
    ? null
    : minuteOfDay(timeOfLocal(run.startLocal)) +
        Math.round(run.durationSeconds / SECONDS_PER_MINUTE);
}

export function runTimes(runs: readonly GarminActivity[]): string | undefined {
  const inOrder = [...runs].sort((left, right) =>
    left.startLocal.localeCompare(right.startLocal),
  );
  const first = inOrder.at(0);
  const last = inOrder.at(-1);
  if (first === undefined || last === undefined) {
    return undefined;
  }
  const start = timeOfLocal(first.startLocal);
  const end = runEndMinute(last);
  return end === null
    ? `from ${start}`
    : formatTimeSpan(start, timeOfMinute(end));
}

export function runTexts(runs: readonly GarminActivity[]): LogTexts | null {
  return runs.length === 0
    ? null
    : withDetail(runSummary(runs), runTimes(runs));
}

function alcoholText(day: DayResponse): string | null {
  const { alcoholicDrinksByType, volumeMlByType } = day.totals;
  const types = ALCOHOLIC_DRINK_TYPES.filter(
    (type) => alcoholicDrinksByType[type] > 0,
  );
  if (types.length === 0) {
    return null;
  }
  const counts = types.map((type) => {
    const count = alcoholicDrinksByType[type];
    const noun = ALCOHOLIC_DRINK_NOUNS[type];
    return `${String(count)} ${count === 1 ? noun.one : noun.several}`;
  });
  const volume = types.reduce((sum, type) => sum + volumeMlByType[type], 0);
  return [...counts, formatVolume(volume)].join(SEPARATOR);
}

function softDrinkTotal(day: DayResponse, type: SoftDrinkType): string | null {
  if (type === "coffee") {
    return day.totals.coffeeCups === 0
      ? null
      : formatCups(day.totals.coffeeCups);
  }
  const millilitres = day.totals.volumeMlByType[type];
  return millilitres === 0 ? null : formatVolume(millilitres);
}

function softDrinksText(day: DayResponse): string | undefined {
  const drinks = SOFT_DRINK_TYPES.flatMap((type) => {
    const total = softDrinkTotal(day, type);
    return total === null ? [] : [`${SOFT_DRINK_LABELS[type]} ${total}`];
  });
  return joined(
    drinks.map((drink, index) =>
      index === 0 ? drink : `${drink.charAt(0).toLowerCase()}${drink.slice(1)}`,
    ),
  );
}

export function drinksTexts(day: DayResponse): LogTexts | null {
  const alcohol = alcoholText(day);
  const softDrinks = softDrinksText(day);
  return alcohol === null && softDrinks === undefined
    ? null
    : withDetail(alcohol ?? NO_ALCOHOL, softDrinks);
}

function outingEndMinute(outing: Outing): number | null {
  if (outing.start === null || outing.end === null) {
    return null;
  }
  const startShift = minuteOfLogDay(outing.start) - minuteOfDay(outing.start);
  return (
    minuteOfDay(outing.end) +
    startShift +
    (outing.endsNextDay ? MINUTES_PER_DAY : 0)
  );
}

function outingTimes(outings: readonly Outing[]): string | null {
  const starts = outings.flatMap((outing) =>
    outing.start === null ? [] : [outing.start],
  );
  const firstStart = starts.reduce<string | null>(
    (first, start) =>
      first === null || minuteOfLogDay(start) < minuteOfLogDay(first)
        ? start
        : first,
    null,
  );
  if (firstStart === null) {
    return null;
  }
  const lastEnd = outings.reduce<number | null>((last, outing) => {
    const end = outingEndMinute(outing);
    return end !== null && (last === null || end > last) ? end : last;
  }, null);
  return lastEnd === null
    ? `from ${firstStart}`
    : formatTimeSpan(firstStart, timeOfMinute(lastEnd));
}

function everyoneOn(outings: readonly Outing[]): readonly string[] {
  return [...new Set(outings.flatMap((outing) => outing.people))];
}

export function outingsTexts(day: DayResponse): LogTexts | null {
  const { outings } = day;
  const [only] = outings;
  if (only === undefined) {
    return null;
  }
  return withDetail(
    outings.length === 1 ? only.description : formatOutingCount(outings.length),
    joined([outingTimes(outings), formatCompany(everyoneOn(outings))]),
  );
}

export function learningTexts(
  learning: LearningDayResponse | undefined,
): LogTexts | null {
  const [value, detail] =
    learning === undefined ? [] : learningDayParts(learning.totals, true);
  return value === undefined ? null : withDetail(value, detail);
}

function totalDuration(workouts: readonly GymWorkout[]): string | null {
  const durations = workouts.flatMap((workout) =>
    workout.durationSeconds === null ? [] : [workout.durationSeconds],
  );
  return durations.length === 0
    ? null
    : formatWorkoutDuration(
        durations.reduce((sum, seconds) => sum + seconds, 0),
      );
}

function firstStart(workouts: readonly GymWorkout[]): string | null {
  return workouts.reduce<string | null>(
    (first, { start }) =>
      start !== null &&
      (first === null || minuteOfLogDay(start) < minuteOfLogDay(first))
        ? start
        : first,
    null,
  );
}

export function workoutsTexts(
  gym: GymDayResponse | undefined,
): LogTexts | null {
  const workouts = gym?.workouts ?? [];
  const [only] = workouts;
  if (only === undefined) {
    return null;
  }
  const sets = workouts.reduce((sum, workout) => sum + workout.sets.length, 0);
  return withDetail(
    workouts.length === 1
      ? (only.routineName ?? UNNAMED_WORKOUT)
      : formatWorkoutCount(workouts.length),
    joined([
      firstStart(workouts),
      formatSetCount(sets),
      totalDuration(workouts),
    ]),
  );
}

export function scoresTexts(day: DayResponse): LogTexts | null {
  const value = joined([
    day.mood === null ? null : `Mood ${formatScore(day.mood, SCORE_MAX)}`,
    day.energy === null ? null : `Energy ${formatScore(day.energy, SCORE_MAX)}`,
  ]);
  return value === undefined ? null : { value };
}
