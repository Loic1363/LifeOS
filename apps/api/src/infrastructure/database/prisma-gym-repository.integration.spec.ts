import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  addDays,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  BUILT_IN_EXERCISES,
  type ExerciseDetails,
} from "../../domain/gym/exercise.js";
import type { RoutineDetails } from "../../domain/gym/routine.js";
import type { WorkoutDetails, WorkoutSet } from "../../domain/gym/workout.js";
import { PrismaGymRepository } from "./prisma-gym-repository.js";

const prisma = createTestPrismaClient();
const gym = new PrismaGymRepository(prisma);

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const FRIDAY = addDays(SUNDAY, -2);

const BENCH_PRESS: ExerciseDetails = {
  name: "Bench press",
  measure: "reps",
  load: "weighted",
};

async function idOf(key: string): Promise<number> {
  const exercise = (await gym.listExercises()).find(
    (candidate) => candidate.builtInKey === key,
  );
  if (exercise === undefined) {
    throw new Error(`The built-in exercise ${key} is missing`);
  }
  return exercise.id;
}

async function typicalSets(): Promise<readonly WorkoutSet[]> {
  const pushUp = await idOf("pushUp");
  const crunch = await idOf("crunch");
  const curl = await idOf("dumbbellBicepsCurl");
  const three = <Item>(item: Item): Item[] => [item, item, item];
  return [
    ...three({ exerciseId: pushUp, reps: 8, seconds: null, weightKg: null }),
    ...three({ exerciseId: crunch, reps: 10, seconds: null, weightKg: null }),
    ...three({ exerciseId: curl, reps: 10, seconds: null, weightKg: 10 }),
  ];
}

async function homeRoutine(): Promise<RoutineDetails> {
  return {
    name: "Home routine",
    restSeconds: 60,
    exercises: [
      {
        exerciseId: await idOf("pushUp"),
        sets: 3,
        reps: 8,
        seconds: null,
        weightKg: null,
      },
      {
        exerciseId: await idOf("plank"),
        sets: 2,
        reps: null,
        seconds: 40,
        weightKg: null,
      },
      {
        exerciseId: await idOf("dumbbellBicepsCurl"),
        sets: 3,
        reps: 10,
        seconds: null,
        weightKg: 12.5,
      },
    ],
  };
}

async function workoutOn(
  day = SUNDAY,
  overrides: Partial<WorkoutDetails> = {},
): Promise<WorkoutDetails> {
  return {
    day,
    routineId: null,
    startMinute: null,
    durationSeconds: null,
    notes: null,
    sets: await typicalSets(),
    ...overrides,
  };
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaGymRepository exercises", () => {
  it("lists the six built-in exercises of the migration, unused, after a cleanup", async () => {
    expect(
      (await gym.listExercises()).map(
        ({ name, measure, load, builtInKey, figure, inUse }) => ({
          key: builtInKey,
          name,
          measure,
          load,
          figure,
          inUse,
        }),
      ),
    ).toEqual(
      BUILT_IN_EXERCISES.map((exercise) => ({ ...exercise, inUse: false })),
    );
  });

  it("adds a custom exercise without a key or a figure, and renames it", async () => {
    const added = await gym.addExercise(BENCH_PRESS);

    expect(added).toMatchObject({
      ...BENCH_PRESS,
      builtInKey: null,
      figure: null,
      inUse: false,
    });
    expect(
      await gym.updateExercise(added.id, { ...BENCH_PRESS, name: "Bench" }),
    ).toMatchObject({ id: added.id, name: "Bench" });
    expect(await gym.listExercises()).toHaveLength(7);
  });

  it("refuses two exercises whose names differ only by case or spaces", async () => {
    await gym.addExercise(BENCH_PRESS);

    await expect(
      gym.addExercise({ ...BENCH_PRESS, name: "bench  PRESS" }),
    ).rejects.toThrow();
  });

  it("never changes or removes a built-in exercise", async () => {
    const pushUp = await idOf("pushUp");

    expect(await gym.updateExercise(pushUp, BENCH_PRESS)).toBeNull();
    expect(await gym.removeExercise(pushUp)).toBe(false);
    expect(await gym.listExercises()).toHaveLength(6);
  });

  it("removes a custom exercise only while no routine and no set uses it", async () => {
    const used = await gym.addExercise(BENCH_PRESS);
    const unused = await gym.addExercise({ ...BENCH_PRESS, name: "Row" });
    await gym.addWorkout(
      await workoutOn(SUNDAY, {
        sets: [{ exerciseId: used.id, reps: 5, seconds: null, weightKg: 60 }],
      }),
    );

    expect(await gym.removeExercise(used.id)).toBe(false);
    expect(await gym.removeExercise(unused.id)).toBe(true);
    expect(await gym.removeExercise(999)).toBe(false);
    expect(
      (await gym.listExercises()).find((exercise) => exercise.id === used.id)
        ?.inUse,
    ).toBe(true);
  });

  it("marks an exercise as in use once a routine plans it", async () => {
    await gym.addRoutine(await homeRoutine());

    expect(
      (await gym.listExercises())
        .filter((exercise) => exercise.inUse)
        .map((exercise) => exercise.builtInKey),
    ).toEqual(["pushUp", "dumbbellBicepsCurl", "plank"]);
  });
});

describe("PrismaGymRepository routines", () => {
  it("round trips a routine with its exercises in order, amounts and rest", async () => {
    const details = await homeRoutine();
    const added = await gym.addRoutine(details);

    expect(added).toEqual({ id: added.id, ...details, lastWorkoutDay: null });
    expect(await gym.findRoutine(added.id)).toEqual(added);
    expect(await gym.listRoutines()).toEqual([added]);
  });

  it("replaces the exercises of a routine when it is updated", async () => {
    const details = await homeRoutine();
    const added = await gym.addRoutine(details);
    const reversed = [...details.exercises].reverse().slice(0, 2);

    const updated = await gym.updateRoutine(added.id, {
      name: "Short routine",
      restSeconds: 45,
      exercises: reversed,
    });

    expect(updated).toMatchObject({
      id: added.id,
      name: "Short routine",
      restSeconds: 45,
      exercises: reversed,
    });
    expect(await gym.updateRoutine(999, details)).toBeNull();
  });

  it("adds a new routine last and reorders the routines", async () => {
    const details = await homeRoutine();
    const first = await gym.addRoutine({ ...details, name: "First" });
    const second = await gym.addRoutine({ ...details, name: "Second" });
    const third = await gym.addRoutine({ ...details, name: "Third" });

    expect((await gym.listRoutines()).map((routine) => routine.name)).toEqual([
      "First",
      "Second",
      "Third",
    ]);

    await gym.orderRoutines([third.id, first.id, second.id]);

    expect((await gym.listRoutines()).map((routine) => routine.name)).toEqual([
      "Third",
      "First",
      "Second",
    ]);
  });

  it("removes a routine with its plan and keeps its workouts without a routine", async () => {
    const routine = await gym.addRoutine(await homeRoutine());
    const workout = await gym.addWorkout(
      await workoutOn(SUNDAY, { routineId: routine.id }),
    );

    expect(await gym.removeRoutine(routine.id)).toBe(true);
    expect(await gym.removeRoutine(routine.id)).toBe(false);
    expect(await gym.listRoutines()).toEqual([]);
    expect((await gym.findWorkout(workout.id))?.routineId).toBeNull();
    expect((await gym.findWorkout(workout.id))?.sets).toHaveLength(9);
  });

  it("knows the day a routine was last done and finds that workout", async () => {
    const routine = await gym.addRoutine(await homeRoutine());
    await gym.addWorkout(await workoutOn(FRIDAY, { routineId: routine.id }));
    const morning = await gym.addWorkout(
      await workoutOn(SUNDAY, { routineId: routine.id, startMinute: 450 }),
    );
    const evening = await gym.addWorkout(
      await workoutOn(SUNDAY, { routineId: routine.id, startMinute: 1110 }),
    );
    await gym.addWorkout(await workoutOn(addDays(SUNDAY, 1)));

    expect((await gym.findRoutine(routine.id))?.lastWorkoutDay).toEqual(SUNDAY);
    expect((await gym.findLastWorkoutOfRoutine(routine.id))?.id).toBe(
      evening.id,
    );
    expect(morning.id).toBeLessThan(evening.id);
    expect(await gym.findLastWorkoutOfRoutine(999)).toBeNull();
  });

  it("takes the workout recorded last when one of the day has no start time", async () => {
    const routine = await gym.addRoutine(await homeRoutine());
    await gym.addWorkout(await workoutOn(SUNDAY, { routineId: routine.id }));
    const guided = await gym.addWorkout(
      await workoutOn(SUNDAY, { routineId: routine.id, startMinute: 1043 }),
    );

    expect((await gym.findLastWorkoutOfRoutine(routine.id))?.id).toBe(
      guided.id,
    );
  });
});

describe("PrismaGymRepository workouts", () => {
  it("round trips the typical session with its nine sets in order", async () => {
    const details = await workoutOn(SUNDAY, {
      startMinute: 1110,
      durationSeconds: 1260,
      notes: "Felt strong",
    });
    const added = await gym.addWorkout(details);

    expect(added).toEqual({ id: added.id, ...details });
    expect(await gym.findWorkout(added.id)).toEqual(added);
    expect(await gym.findWorkout(999)).toBeNull();
  });

  it("stores weights by quarter kilograms", async () => {
    const curl = await idOf("dumbbellBicepsCurl");
    const added = await gym.addWorkout(
      await workoutOn(SUNDAY, {
        sets: [{ exerciseId: curl, reps: 10, seconds: null, weightKg: 12.25 }],
      }),
    );

    expect((await gym.findWorkout(added.id))?.sets[0]?.weightKg).toBe(12.25);
  });

  it("replaces the sets and the details of a workout when it is updated", async () => {
    const added = await gym.addWorkout(await workoutOn());
    const plank = await idOf("plank");

    const updated = await gym.updateWorkout(added.id, {
      day: FRIDAY,
      routineId: null,
      startMinute: 480,
      durationSeconds: 600,
      notes: null,
      sets: [{ exerciseId: plank, reps: null, seconds: 45, weightKg: null }],
    });

    expect(updated).toEqual({
      id: added.id,
      day: FRIDAY,
      routineId: null,
      startMinute: 480,
      durationSeconds: 600,
      notes: null,
      sets: [{ exerciseId: plank, reps: null, seconds: 45, weightKg: null }],
    });
    expect(await prisma.gymSet.count()).toBe(1);
    expect(await gym.updateWorkout(999, await workoutOn())).toBeNull();
  });

  it("removes a workout with its sets", async () => {
    const added = await gym.addWorkout(await workoutOn());

    expect(await gym.removeWorkout(added.id)).toBe(true);
    expect(await gym.removeWorkout(added.id)).toBe(false);
    expect(await prisma.gymSet.count()).toBe(0);
  });

  it("finds the workouts of a range by day, then start time with untimed ones last", async () => {
    const untimed = await gym.addWorkout(await workoutOn(SUNDAY));
    const evening = await gym.addWorkout(
      await workoutOn(SUNDAY, { startMinute: 1110 }),
    );
    const morning = await gym.addWorkout(
      await workoutOn(SUNDAY, { startMinute: 450 }),
    );
    const friday = await gym.addWorkout(await workoutOn(FRIDAY));
    await gym.addWorkout(await workoutOn(addDays(SUNDAY, 1)));

    expect(
      (await gym.findWorkoutsBetween(FRIDAY, SUNDAY)).map(
        (workout) => workout.id,
      ),
    ).toEqual([friday.id, morning.id, evening.id, untimed.id]);
    expect(await gym.findWorkoutsBetween(SUNDAY, SUNDAY)).toHaveLength(3);
    expect(await gym.findWorkoutsUntil(FRIDAY)).toHaveLength(1);
    expect(await gym.findWorkoutsUntil(addDays(SUNDAY, 1))).toHaveLength(5);
  });

  it("puts a workout started before five after the evening of its log day", async () => {
    const afterMidnight = await gym.addWorkout(
      await workoutOn(SUNDAY, { startMinute: 60 }),
    );
    const evening = await gym.addWorkout(
      await workoutOn(SUNDAY, { startMinute: 1380 }),
    );
    const untimed = await gym.addWorkout(await workoutOn(SUNDAY));

    expect(
      (await gym.findWorkoutsBetween(SUNDAY, SUNDAY)).map(
        (workout) => workout.id,
      ),
    ).toEqual([evening.id, afterMidnight.id, untimed.id]);
    expect(
      (await gym.findWorkoutsUntil(SUNDAY)).map((workout) => workout.id),
    ).toEqual([evening.id, afterMidnight.id, untimed.id]);
  });

  it("takes the workout started after midnight as the last one of a routine", async () => {
    const routine = await gym.addRoutine(await homeRoutine());
    const afterMidnight = await gym.addWorkout(
      await workoutOn(SUNDAY, { routineId: routine.id, startMinute: 60 }),
    );
    await gym.addWorkout(
      await workoutOn(SUNDAY, { routineId: routine.id, startMinute: 1380 }),
    );

    expect((await gym.findLastWorkoutOfRoutine(routine.id))?.id).toBe(
      afterMidnight.id,
    );
  });

  it("counts the sets of each day over all its workouts", async () => {
    const pushUp = await idOf("pushUp");
    const one: WorkoutSet = {
      exerciseId: pushUp,
      reps: 8,
      seconds: null,
      weightKg: null,
    };
    await gym.addWorkout(await workoutOn(FRIDAY, { sets: [one] }));
    await gym.addWorkout(await workoutOn(FRIDAY, { sets: [one, one] }));
    await gym.addWorkout(await workoutOn(SUNDAY));
    await gym.addWorkout(await workoutOn(addDays(SUNDAY, 1)));

    expect(await gym.countSetsPerDay(FRIDAY, SUNDAY)).toEqual([
      { date: FRIDAY, sets: 3 },
      { date: SUNDAY, sets: 9 },
    ]);
    expect(
      await gym.countSetsPerDay(addDays(FRIDAY, -9), addDays(FRIDAY, -1)),
    ).toEqual([]);
  });
});
