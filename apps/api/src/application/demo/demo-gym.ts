import {
  type CalendarDate,
  addDays,
} from "../../domain/calendar/calendar-date.js";
import { DAYS_PER_WEEK, isoWeekday } from "../../domain/calendar/iso-week.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../domain/numbers/seeded-random.js";

export const DEMO_GYM_SEED = 20251022;
export const DEMO_GYM_WEEKS = 12;
export const DEMO_HOME_ROUTINE = "Home routine";
export const DEMO_CORE_ROUTINE = "Core and legs";

export interface DemoGymSet {
  readonly exercise: string;
  readonly reps: number | null;
  readonly seconds: number | null;
  readonly weightKg: number | null;
}

export interface DemoPlannedExercise extends DemoGymSet {
  readonly sets: number;
}

export interface DemoGymRoutine {
  readonly name: string;
  readonly restSeconds: number;
  readonly exercises: readonly DemoPlannedExercise[];
}

export interface DemoGymWorkout {
  readonly day: CalendarDate;
  readonly routine: string;
  readonly startMinute: number;
  readonly durationSeconds: number;
  readonly sets: readonly DemoGymSet[];
}

export interface DemoGym {
  readonly routines: readonly DemoGymRoutine[];
  readonly workouts: readonly DemoGymWorkout[];
}

const MONDAY = 1;
const WEDNESDAY = 3;
const FRIDAY = 5;
const SUNDAY = 7;
const REGULAR_DAY_CHANCE = 0.8;
const SUNDAY_CHANCE = 0.35;
const CORE_ROUTINE_CHANCE = 0.3;
const SHORT_WORKOUT_CHANCE = 0.08;
const SETS_PER_EXERCISE = 3;
const EVENING_START_MINUTE = 18 * 60;
const QUARTER_HOUR = 15;
const EVENING_QUARTERS = 6;
const SHORTEST_DURATION_SECONDS = 12 * 60;
const LONGEST_DURATION_SECONDS = 21 * 60;
const LIGHT_CURL_WEEKS = 4;
const LIGHT_CURL_KG = 8;
const CURL_KG = 10;
const EARLY_PUSH_UP_WEEKS = 6;

const repsOf = (
  exercise: string,
  reps: number,
  weightKg: number | null = null,
): DemoGymSet => ({ exercise, reps, seconds: null, weightKg });

const holdOf = (exercise: string, seconds: number): DemoGymSet => ({
  exercise,
  reps: null,
  seconds,
  weightKg: null,
});

const planned = (set: DemoGymSet): DemoPlannedExercise => ({
  ...set,
  sets: SETS_PER_EXERCISE,
});

export const DEMO_GYM_ROUTINES: readonly DemoGymRoutine[] = [
  {
    name: DEMO_HOME_ROUTINE,
    restSeconds: 60,
    exercises: [
      planned(repsOf("pushUp", 8)),
      planned(repsOf("crunch", 10)),
      planned(repsOf("dumbbellBicepsCurl", 10, CURL_KG)),
    ],
  },
  {
    name: DEMO_CORE_ROUTINE,
    restSeconds: 45,
    exercises: [
      planned(repsOf("bodyweightSquat", 15)),
      planned(holdOf("plank", 40)),
      planned(repsOf("elevatedPushUp", 10)),
    ],
  },
];

function trainingChance(date: CalendarDate): number {
  const weekday = isoWeekday(date);
  if (weekday === SUNDAY) {
    return SUNDAY_CHANCE;
  }
  return [MONDAY, WEDNESDAY, FRIDAY].includes(weekday) ? REGULAR_DAY_CHANCE : 0;
}

function threeSets(
  first: DemoGymSet,
  lastSetDrop: number,
): readonly DemoGymSet[] {
  const last: DemoGymSet =
    first.reps === null
      ? { ...first, seconds: (first.seconds ?? 0) - lastSetDrop * 5 }
      : { ...first, reps: first.reps - lastSetDrop };
  return [first, first, last];
}

function homeSets(
  weeksAgo: number,
  random: SeededRandom,
): readonly DemoGymSet[] {
  const pushUps = weeksAgo >= EARLY_PUSH_UP_WEEKS ? 6 : 8;
  const curlKg = weeksAgo >= LIGHT_CURL_WEEKS ? LIGHT_CURL_KG : CURL_KG;
  return [
    ...threeSets(repsOf("pushUp", pushUps), random.integer(0, 2)),
    ...threeSets(repsOf("crunch", 10), 0),
    ...threeSets(
      repsOf("dumbbellBicepsCurl", 10, curlKg),
      random.integer(0, 1),
    ),
  ];
}

function coreSets(
  weeksAgo: number,
  random: SeededRandom,
): readonly DemoGymSet[] {
  const hold = weeksAgo >= EARLY_PUSH_UP_WEEKS ? 30 : 40;
  return [
    ...threeSets(repsOf("bodyweightSquat", 15), 0),
    ...threeSets(holdOf("plank", hold), random.integer(0, 1)),
    ...threeSets(repsOf("elevatedPushUp", 10), random.integer(0, 2)),
  ];
}

function workoutOn(
  day: CalendarDate,
  weeksAgo: number,
  random: SeededRandom,
): DemoGymWorkout {
  const core = random.chance(CORE_ROUTINE_CHANCE);
  const sets = core ? coreSets(weeksAgo, random) : homeSets(weeksAgo, random);
  const short = random.chance(SHORT_WORKOUT_CHANCE);
  return {
    day,
    routine: core ? DEMO_CORE_ROUTINE : DEMO_HOME_ROUTINE,
    startMinute:
      EVENING_START_MINUTE + random.integer(0, EVENING_QUARTERS) * QUARTER_HOUR,
    durationSeconds: random.integer(
      SHORTEST_DURATION_SECONDS,
      LONGEST_DURATION_SECONDS,
    ),
    sets: short ? sets.slice(0, 2) : sets,
  };
}

export function generateDemoGym(today: CalendarDate): DemoGym {
  const random = createSeededRandom(DEMO_GYM_SEED);
  const workouts: DemoGymWorkout[] = [];
  for (
    let daysAgo = DEMO_GYM_WEEKS * DAYS_PER_WEEK - 1;
    daysAgo >= 0;
    daysAgo--
  ) {
    const day = addDays(today, -daysAgo);
    if (random.chance(trainingChance(day))) {
      workouts.push(
        workoutOn(day, Math.floor(daysAgo / DAYS_PER_WEEK), random),
      );
    }
  }
  return { routines: DEMO_GYM_ROUTINES, workouts };
}
