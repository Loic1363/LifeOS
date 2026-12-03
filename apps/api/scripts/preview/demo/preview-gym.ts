import type {
  DemoGym,
  DemoGymRoutine,
  DemoGymSet,
  DemoGymWorkout,
} from "../../../src/application/demo/demo-gym.ts";
import type { CalendarDate } from "../../../src/domain/calendar/calendar-date.ts";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../../src/domain/numbers/seeded-random.ts";
import {
  PREVIEW_SEED,
  type PreviewDay,
  isOnWeeklyCycle,
  previewDays,
} from "./preview-period.ts";

export const UPPER_BODY_ROUTINE = "Upper body";
export const LEGS_AND_CORE_ROUTINE = "Legs and core";
export const GYM_CYCLE = [0, 2, 4] as const;
export const TODAY_WORKOUT_MINUTE = 7 * 60 + 15;

const GYM_SEED = PREVIEW_SEED + 3;
const SKIPPED_SESSION_CHANCE = 0.12;
const SETS_PER_EXERCISE = 3;
const QUARTER_HOUR = 15;
const PROGRESSION_LEVELS = 4;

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

export const PREVIEW_ROUTINES: readonly DemoGymRoutine[] = [
  {
    name: UPPER_BODY_ROUTINE,
    restSeconds: 60,
    exercises: [
      { ...repsOf("pushUp", 10), sets: SETS_PER_EXERCISE },
      { ...repsOf("dumbbellBicepsCurl", 10, 10), sets: SETS_PER_EXERCISE },
      { ...holdOf("plank", 45), sets: SETS_PER_EXERCISE },
    ],
  },
  {
    name: LEGS_AND_CORE_ROUTINE,
    restSeconds: 45,
    exercises: [
      { ...repsOf("bodyweightSquat", 15), sets: SETS_PER_EXERCISE },
      { ...repsOf("crunch", 15), sets: SETS_PER_EXERCISE },
      { ...repsOf("elevatedPushUp", 12), sets: SETS_PER_EXERCISE },
    ],
  },
];

function threeSets(first: DemoGymSet, drop: number): readonly DemoGymSet[] {
  const last =
    first.reps === null
      ? { ...first, seconds: (first.seconds ?? 0) - drop * 5 }
      : { ...first, reps: first.reps - drop };
  return [first, first, last];
}

function setsOf(
  routine: string,
  level: number,
  random: SeededRandom,
): readonly DemoGymSet[] {
  if (routine === UPPER_BODY_ROUTINE) {
    return [
      ...threeSets(repsOf("pushUp", 6 + level), random.integer(0, 2)),
      ...threeSets(
        repsOf("dumbbellBicepsCurl", 10, level >= 3 ? 10 : 8),
        random.integer(0, 1),
      ),
      ...threeSets(holdOf("plank", 30 + 5 * level), random.integer(0, 1)),
    ];
  }
  return [
    ...threeSets(repsOf("bodyweightSquat", 12 + level), 0),
    ...threeSets(repsOf("crunch", 10 + level), random.integer(0, 2)),
    ...threeSets(repsOf("elevatedPushUp", 8 + level), random.integer(0, 2)),
  ];
}

function workoutOn(
  day: PreviewDay,
  session: number,
  random: SeededRandom,
): DemoGymWorkout {
  const routine =
    session % 2 === 0 ? UPPER_BODY_ROUTINE : LEGS_AND_CORE_ROUTINE;
  const level = Math.min(
    PROGRESSION_LEVELS - 1,
    Math.floor(day.progress * PROGRESSION_LEVELS),
  );
  return {
    day: day.date,
    routine,
    startMinute:
      day.daysAgo === 0
        ? TODAY_WORKOUT_MINUTE
        : 7 * 60 + random.integer(0, 2) * QUARTER_HOUR,
    durationSeconds: random.integer(16, 26) * 60,
    sets: setsOf(routine, level, random),
  };
}

export function generatePreviewGym(today: CalendarDate): DemoGym {
  const random = createSeededRandom(GYM_SEED);
  const workouts: DemoGymWorkout[] = [];
  for (const day of previewDays(today)) {
    if (!isOnWeeklyCycle(day.daysAgo, GYM_CYCLE)) {
      continue;
    }
    if (day.daysAgo > 0 && random.chance(SKIPPED_SESSION_CHANCE)) {
      continue;
    }
    workouts.push(workoutOn(day, workouts.length, random));
  }
  return { routines: PREVIEW_ROUTINES, workouts };
}
