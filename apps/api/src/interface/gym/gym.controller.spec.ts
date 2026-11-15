import {
  apiErrorResponseSchema,
  gymDayResponseSchema,
  gymExerciseSchema,
  gymExercisesResponseSchema,
  gymOverviewResponseSchema,
  gymRoutineSchema,
  gymRoutineSessionSchema,
  gymRoutinesResponseSchema,
  gymWorkoutSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  BUILT_IN_MESSAGE,
  EXERCISE_IN_USE_MESSAGE,
  KIND_IN_USE_MESSAGE,
  NAME_TAKEN_MESSAGE,
} from "../../application/gym/manage-exercises.js";
import { UNKNOWN_ROUTINE_MESSAGE } from "../../application/gym/manage-workouts.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";

const SUNDAY_NOON = new Date("2026-11-15T12:00:00Z");
const SUNDAY_AT_TWO_IN_THE_NIGHT = new Date("2026-11-15T01:00:00Z");

let gym: FakeGymRepository;
let goals: FakeGoalsRepository;
let api: TestApi;

async function startAt(now: Date): Promise<void> {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals,
    clock: new FixedClock(now),
    gym,
  });
}

beforeEach(async () => {
  gym = new FakeGymRepository();
  goals = new FakeGoalsRepository();
  await startAt(SUNDAY_NOON);
});

afterEach(async () => {
  await api.app.close();
});

function id(key: string): number {
  return gym.builtIn(key).id;
}

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

function repsSets(key: string, count: number, reps: number, weightKg?: number) {
  return Array.from({ length: count }, () => ({
    exerciseId: id(key),
    reps,
    ...(weightKg === undefined ? {} : { weightKg }),
  }));
}

function typicalSets() {
  return [
    ...repsSets("pushUp", 3, 8),
    ...repsSets("crunch", 3, 10),
    ...repsSets("dumbbellBicepsCurl", 3, 10, 10),
  ];
}

function homeRoutine() {
  return {
    name: "Home routine",
    exercises: [
      { exerciseId: id("pushUp"), sets: 3, reps: 8 },
      { exerciseId: id("crunch"), sets: 3, reps: 10 },
      { exerciseId: id("dumbbellBicepsCurl"), sets: 3, reps: 10, weightKg: 10 },
    ],
  };
}

async function addRoutine(routine: Record<string, unknown> = homeRoutine()) {
  const response = await request(api.server)
    .post("/api/gym/routines")
    .send(routine)
    .expect(201);
  return parseBody(response, gymRoutineSchema);
}

async function addWorkout(workout: Record<string, unknown>) {
  const response = await request(api.server)
    .post("/api/gym/workouts")
    .send(workout)
    .expect(201);
  return parseBody(response, gymWorkoutSchema);
}

async function addExercise(exercise: Record<string, unknown>) {
  const response = await request(api.server)
    .post("/api/gym/exercises")
    .send(exercise)
    .expect(201);
  return parseBody(response, gymExerciseSchema);
}

async function day(date: string) {
  const response = await request(api.server)
    .get(`/api/gym/days/${date}`)
    .expect(200);
  return parseBody(response, gymDayResponseSchema);
}

async function overview(query = "") {
  const response = await request(api.server)
    .get(`/api/gym/overview${query}`)
    .expect(200);
  return parseBody(response, gymOverviewResponseSchema);
}

async function session(routineId: number) {
  const response = await request(api.server)
    .get(`/api/gym/routines/${String(routineId)}/session`)
    .expect(200);
  return parseBody(response, gymRoutineSessionSchema);
}

describe("GET /api/gym/exercises", () => {
  it("lists the six built-in exercises with their measure, load and figure", async () => {
    const response = await request(api.server)
      .get("/api/gym/exercises")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(
      parseBody(response, gymExercisesResponseSchema).exercises.map(
        ({ name, measure, load, builtIn, figure, inUse }) => [
          name,
          measure,
          load,
          builtIn,
          figure,
          inUse,
        ],
      ),
    ).toEqual([
      ["Push-up", "reps", "bodyweight", "pushUp", "pushUp", false],
      [
        "Elevated push-up",
        "reps",
        "bodyweight",
        "elevatedPushUp",
        "elevatedPushUp",
        false,
      ],
      [
        "Bodyweight squat",
        "reps",
        "bodyweight",
        "bodyweightSquat",
        "squat",
        false,
      ],
      [
        "Dumbbell biceps curl",
        "reps_per_side",
        "weighted",
        "dumbbellBicepsCurl",
        "curl",
        false,
      ],
      ["Plank", "seconds", "bodyweight", "plank", "plank", false],
      ["Crunch", "reps", "bodyweight", "crunch", "crunch", false],
    ]);
  });
});

describe("custom exercises", () => {
  it("adds one without a figure, with its name tidied", async () => {
    expect(
      await addExercise({
        name: "  Leg   press ",
        measure: "reps",
        load: "weighted",
      }),
    ).toEqual({
      id: 7,
      name: "Leg press",
      measure: "reps",
      load: "weighted",
      builtIn: null,
      figure: null,
      inUse: false,
    });
  });

  it("refuses a name already taken, whatever its case", async () => {
    const response = await request(api.server)
      .post("/api/gym/exercises")
      .send({ name: "PLANK", measure: "seconds", load: "bodyweight" })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "name", message: NAME_TAKEN_MESSAGE },
    ]);
  });

  it("refuses an unknown measure and an unknown field", async () => {
    const unknownMeasure = await request(api.server)
      .post("/api/gym/exercises")
      .send({ name: "Row", measure: "metres", load: "bodyweight" })
      .expect(400);
    const unknownField = await request(api.server)
      .post("/api/gym/exercises")
      .send({ name: "Row", measure: "reps", load: "weighted", figure: "curl" })
      .expect(400);

    expect(issuesOf(unknownMeasure).map((issue) => issue.path)).toEqual([
      "measure",
    ]);
    expect(issuesOf(unknownField).map((issue) => issue.path)).toEqual([""]);
  });

  it("renames one, and changes its kind while nothing uses it", async () => {
    const added = await addExercise({
      name: "Row",
      measure: "reps",
      load: "weighted",
    });

    const response = await request(api.server)
      .put(`/api/gym/exercises/${String(added.id)}`)
      .send({
        name: "Bent-over row",
        measure: "reps_per_side",
        load: "weighted",
      })
      .expect(200);

    expect(parseBody(response, gymExerciseSchema)).toMatchObject({
      id: added.id,
      name: "Bent-over row",
      measure: "reps_per_side",
    });
  });

  it("keeps the measure and the load of an exercise that a workout uses", async () => {
    const added = await addExercise({
      name: "Row",
      measure: "reps",
      load: "weighted",
    });
    await addWorkout({
      sets: [{ exerciseId: added.id, reps: 8, weightKg: 20 }],
    });

    const renamed = await request(api.server)
      .put(`/api/gym/exercises/${String(added.id)}`)
      .send({ name: "Barbell row", measure: "reps", load: "weighted" })
      .expect(200);
    const changed = await request(api.server)
      .put(`/api/gym/exercises/${String(added.id)}`)
      .send({ name: "Barbell row", measure: "seconds", load: "weighted" })
      .expect(400);

    expect(parseBody(renamed, gymExerciseSchema)).toMatchObject({
      name: "Barbell row",
      inUse: true,
    });
    expect(issuesOf(changed)).toEqual([
      { path: "measure", message: KIND_IN_USE_MESSAGE },
    ]);
  });

  it("never changes or removes a built-in exercise", async () => {
    const changed = await request(api.server)
      .put(`/api/gym/exercises/${String(id("plank"))}`)
      .send({ name: "Board", measure: "seconds", load: "bodyweight" })
      .expect(400);
    const removed = await request(api.server)
      .delete(`/api/gym/exercises/${String(id("plank"))}`)
      .expect(400);

    expect(issuesOf(changed)).toEqual([
      { path: "id", message: BUILT_IN_MESSAGE },
    ]);
    expect(issuesOf(removed)).toEqual([
      { path: "id", message: BUILT_IN_MESSAGE },
    ]);
  });

  it("removes one while unused, refuses once a routine uses it, and answers 404 for an unknown one", async () => {
    const unused = await addExercise({
      name: "Row",
      measure: "reps",
      load: "weighted",
    });
    const used = await addExercise({
      name: "Lunge",
      measure: "reps_per_side",
      load: "bodyweight",
    });
    await addRoutine({
      name: "Legs",
      exercises: [{ exerciseId: used.id, sets: 3, reps: 10 }],
    });

    await request(api.server)
      .delete(`/api/gym/exercises/${String(unused.id)}`)
      .expect(204);
    const refused = await request(api.server)
      .delete(`/api/gym/exercises/${String(used.id)}`)
      .expect(400);
    await request(api.server).delete("/api/gym/exercises/999").expect(404);
    await request(api.server)
      .put("/api/gym/exercises/999")
      .send({ name: "Row", measure: "reps", load: "weighted" })
      .expect(404);

    expect(issuesOf(refused)).toEqual([
      { path: "id", message: EXERCISE_IN_USE_MESSAGE },
    ]);
  });
});

describe("routines", () => {
  it("adds the home routine with a rest of one minute and its exercises in order", async () => {
    const routine = await addRoutine();

    expect(routine).toMatchObject({
      id: 1,
      name: "Home routine",
      restSeconds: 60,
      lastWorkoutDay: null,
    });
    expect(
      routine.exercises.map(({ exercise, sets, reps, seconds, weightKg }) => [
        exercise.name,
        exercise.figure,
        sets,
        reps,
        seconds,
        weightKg,
      ]),
    ).toEqual([
      ["Push-up", "pushUp", 3, 8, null, null],
      ["Crunch", "crunch", 3, 10, null, null],
      ["Dumbbell biceps curl", "curl", 3, 10, null, 10],
    ]);
  });

  it("lists the routines and reorders them", async () => {
    const home = await addRoutine();
    const core = await addRoutine({
      name: "Core",
      restSeconds: 45,
      exercises: [{ exerciseId: id("plank"), sets: 3, seconds: 40 }],
    });

    const listed = await request(api.server)
      .get("/api/gym/routines")
      .expect(200);
    const reordered = await request(api.server)
      .put("/api/gym/routines/order")
      .send({ routineIds: [core.id, home.id] })
      .expect(200);

    expect(
      parseBody(listed, gymRoutinesResponseSchema).routines.map(
        (routine) => routine.name,
      ),
    ).toEqual(["Home routine", "Core"]);
    expect(
      parseBody(reordered, gymRoutinesResponseSchema).routines.map(
        (routine) => routine.name,
      ),
    ).toEqual(["Core", "Home routine"]);
  });

  it("refuses an order that misses a routine or names an unknown one", async () => {
    const home = await addRoutine();

    const response = await request(api.server)
      .put("/api/gym/routines/order")
      .send({ routineIds: [home.id, 42] })
      .expect(400);

    expect(issuesOf(response).map((issue) => issue.path)).toEqual([
      "routineIds",
    ]);
  });

  it("edits a routine: name, rest, exercises and their order", async () => {
    const home = await addRoutine();

    const response = await request(api.server)
      .put(`/api/gym/routines/${String(home.id)}`)
      .send({
        name: "Short routine",
        restSeconds: 90,
        exercises: [
          {
            exerciseId: id("dumbbellBicepsCurl"),
            sets: 2,
            reps: 12,
            weightKg: 12,
          },
          { exerciseId: id("pushUp"), sets: 4, reps: 6 },
        ],
      })
      .expect(200);
    const updated = parseBody(response, gymRoutineSchema);

    expect(updated).toMatchObject({ name: "Short routine", restSeconds: 90 });
    expect(
      updated.exercises.map(({ exercise, sets }) => [exercise.name, sets]),
    ).toEqual([
      ["Dumbbell biceps curl", 2],
      ["Push-up", 4],
    ]);
  });

  it("refuses planned amounts that do not fit the exercise, an exercise twice and an unknown one", async () => {
    const response = await request(api.server)
      .post("/api/gym/routines")
      .send({
        name: "Wrong",
        exercises: [
          { exerciseId: id("dumbbellBicepsCurl"), sets: 3, reps: 10 },
          { exerciseId: id("plank"), sets: 3, reps: 10 },
          { exerciseId: id("pushUp"), sets: 3, reps: 8 },
          { exerciseId: id("pushUp"), sets: 3, reps: 8 },
          { exerciseId: 999, sets: 3, reps: 8 },
        ],
      })
      .expect(400);

    expect(issuesOf(response).map((issue) => issue.path)).toEqual([
      "exercises.0.weightKg",
      "exercises.1.seconds",
      "exercises.1.reps",
      "exercises.3.exerciseId",
      "exercises.4.exerciseId",
    ]);
  });

  it("deletes a routine and answers 404 afterwards", async () => {
    const home = await addRoutine();

    await request(api.server)
      .delete(`/api/gym/routines/${String(home.id)}`)
      .expect(204);
    await request(api.server)
      .delete(`/api/gym/routines/${String(home.id)}`)
      .expect(404);
    await request(api.server)
      .put(`/api/gym/routines/${String(home.id)}`)
      .send(homeRoutine())
      .expect(404);
    await request(api.server)
      .get(`/api/gym/routines/${String(home.id)}/session`)
      .expect(404);
  });
});

describe("GET /api/gym/routines/:id/session", () => {
  it("starts from the plan while the routine was never done", async () => {
    const home = await addRoutine();

    const started = await session(home.id);

    expect(started).toMatchObject({
      routineId: home.id,
      name: "Home routine",
      restSeconds: 60,
      lastWorkoutDay: null,
    });
    expect(
      started.exercises.map(({ exercise, fromLastWorkout, sets }) => [
        exercise.name,
        fromLastWorkout,
        sets.length,
        sets[0]?.reps,
        sets[0]?.weightKg,
      ]),
    ).toEqual([
      ["Push-up", false, 3, 8, null],
      ["Crunch", false, 3, 10, null],
      ["Dumbbell biceps curl", false, 3, 10, 10],
    ]);
  });

  it("starts again from the weights and repetitions of its last workout", async () => {
    const home = await addRoutine();
    await addWorkout({
      day: "2026-11-11",
      routineId: home.id,
      sets: typicalSets(),
    });
    await addWorkout({
      day: "2026-11-13",
      routineId: home.id,
      sets: [
        ...repsSets("pushUp", 2, 9),
        ...repsSets("dumbbellBicepsCurl", 3, 10, 12),
        ...repsSets("dumbbellBicepsCurl", 1, 8, 12),
      ],
    });
    await addWorkout({ day: "2026-11-14", sets: repsSets("pushUp", 3, 20) });

    const started = await session(home.id);

    expect(started.lastWorkoutDay).toBe("2026-11-13");
    expect(
      started.exercises.map(({ exercise, fromLastWorkout, sets }) => [
        exercise.name,
        fromLastWorkout,
        sets.map((set) => [set.reps, set.weightKg]),
      ]),
    ).toEqual([
      [
        "Push-up",
        true,
        [
          [9, null],
          [9, null],
        ],
      ],
      [
        "Crunch",
        false,
        [
          [10, null],
          [10, null],
          [10, null],
        ],
      ],
      [
        "Dumbbell biceps curl",
        true,
        [
          [10, 12],
          [10, 12],
          [10, 12],
          [8, 12],
        ],
      ],
    ]);
  });
});

describe("the last workout of a routine", () => {
  it("is the guided one of the day, even after a workout logged without a time", async () => {
    const home = await addRoutine();
    await addWorkout({ routineId: home.id, sets: typicalSets() });
    await addWorkout({
      routineId: home.id,
      start: "17:23",
      durationSeconds: 600,
      sets: repsSets("dumbbellBicepsCurl", 3, 10, 12),
    });

    const curls = (await session(home.id)).exercises[2];

    expect(curls?.fromLastWorkout).toBe(true);
    expect(curls?.sets.map((set) => set.weightKg)).toEqual([12, 12, 12]);
  });
});

describe("POST /api/gym/workouts", () => {
  it("logs the typical session on the log day, with its totals", async () => {
    const workout = await addWorkout({ sets: typicalSets() });

    expect(workout).toMatchObject({
      id: 1,
      day: "2026-11-15",
      routineId: null,
      routineName: null,
      start: null,
      durationSeconds: null,
      notes: null,
      totals: { exercises: 3, sets: 9, reps: 114, holdSeconds: 0, loadKg: 600 },
    });
    expect(workout.sets).toHaveLength(9);
    expect(workout.sets[8]).toMatchObject({
      exercise: { name: "Dumbbell biceps curl", measure: "reps_per_side" },
      reps: 10,
      weightKg: 10,
    });
  });

  it("keeps the routine, the start time, the duration and the notes", async () => {
    const home = await addRoutine();

    const workout = await addWorkout({
      day: "2026-11-14",
      routineId: home.id,
      start: "18:30",
      durationSeconds: 1260,
      notes: " Felt strong ",
      sets: typicalSets(),
    });

    expect(workout).toMatchObject({
      day: "2026-11-14",
      routineId: home.id,
      routineName: "Home routine",
      start: "18:30",
      durationSeconds: 1260,
      notes: "Felt strong",
    });
  });

  it("belongs to the previous day before five in the morning", async () => {
    await api.app.close();
    await startAt(SUNDAY_AT_TWO_IN_THE_NIGHT);

    expect((await addWorkout({ sets: typicalSets() })).day).toBe("2026-11-14");
  });

  it("refuses a day in the future, an unknown routine and sets that do not fit their exercise", async () => {
    const future = await request(api.server)
      .post("/api/gym/workouts")
      .send({ day: "2026-11-16", sets: typicalSets() })
      .expect(400);
    const unknownRoutine = await request(api.server)
      .post("/api/gym/workouts")
      .send({ routineId: 9, sets: typicalSets() })
      .expect(400);
    const wrongSets = await request(api.server)
      .post("/api/gym/workouts")
      .send({
        sets: [
          { exerciseId: id("plank"), reps: 10 },
          { exerciseId: id("dumbbellBicepsCurl"), reps: 10 },
          { exerciseId: 999, reps: 10 },
        ],
      })
      .expect(400);
    const noSets = await request(api.server)
      .post("/api/gym/workouts")
      .send({ sets: [] })
      .expect(400);

    expect(issuesOf(future)).toEqual([
      { path: "day", message: "must not be in the future" },
    ]);
    expect(issuesOf(unknownRoutine)).toEqual([
      { path: "routineId", message: UNKNOWN_ROUTINE_MESSAGE },
    ]);
    expect(issuesOf(wrongSets).map((issue) => issue.path)).toEqual([
      "sets.0.seconds",
      "sets.0.reps",
      "sets.1.weightKg",
      "sets.2.exerciseId",
    ]);
    expect(issuesOf(noSets).map((issue) => issue.path)).toEqual(["sets"]);
  });
});

describe("PUT and DELETE /api/gym/workouts/:id", () => {
  it("replaces the sets and keeps the day when none is sent", async () => {
    const added = await addWorkout({ day: "2026-11-13", sets: typicalSets() });

    const response = await request(api.server)
      .put(`/api/gym/workouts/${String(added.id)}`)
      .send({ durationSeconds: 900, sets: repsSets("pushUp", 2, 12) })
      .expect(200);

    expect(parseBody(response, gymWorkoutSchema)).toMatchObject({
      id: added.id,
      day: "2026-11-13",
      durationSeconds: 900,
      totals: { exercises: 1, sets: 2, reps: 24 },
    });
  });

  it("moves a workout to another day", async () => {
    const added = await addWorkout({ sets: typicalSets() });

    await request(api.server)
      .put(`/api/gym/workouts/${String(added.id)}`)
      .send({ day: "2026-11-12", sets: typicalSets() })
      .expect(200);

    expect((await day("2026-11-15")).workouts).toEqual([]);
    expect((await day("2026-11-12")).workouts).toHaveLength(1);
  });

  it("removes a workout, and answers 404 for an unknown one", async () => {
    const added = await addWorkout({ sets: typicalSets() });

    await request(api.server)
      .delete(`/api/gym/workouts/${String(added.id)}`)
      .expect(204);
    await request(api.server)
      .delete(`/api/gym/workouts/${String(added.id)}`)
      .expect(404);
    await request(api.server)
      .put(`/api/gym/workouts/${String(added.id)}`)
      .send({ sets: typicalSets() })
      .expect(404);
    expect(gym.allWorkouts()).toEqual([]);
  });

  it("refuses an identifier that is not a positive whole number", async () => {
    await request(api.server).delete("/api/gym/workouts/abc").expect(400);
  });
});

describe("GET /api/gym/days/:date", () => {
  it("is empty and not a session for a day without a workout", async () => {
    expect(await day("2026-11-15")).toEqual({
      date: "2026-11-15",
      workouts: [],
      summary: { workouts: 0, exercises: 0, sets: 0, session: false },
    });
  });

  it("summarises two workouts of a day, the timed one first", async () => {
    await addWorkout({ sets: typicalSets() });
    await addWorkout({
      start: "07:30",
      sets: [{ exerciseId: id("plank"), seconds: 40 }],
    });

    const body = await day("2026-11-15");

    expect(body.summary).toEqual({
      workouts: 2,
      exercises: 4,
      sets: 10,
      session: true,
    });
    expect(body.workouts.map((workout) => workout.start)).toEqual([
      "07:30",
      null,
    ]);
  });

  it("does not make a session of two sets", async () => {
    await addWorkout({ sets: repsSets("pushUp", 2, 8) });

    expect((await day("2026-11-15")).summary.session).toBe(false);
  });

  it("refuses a day in the future and a date that does not exist", async () => {
    await request(api.server).get("/api/gym/days/2026-11-16").expect(400);
    await request(api.server).get("/api/gym/days/2026-02-30").expect(400);
  });
});

describe("GET /api/gym/overview", () => {
  it("is empty before the first workout, against three sessions a week", async () => {
    expect(await overview()).toEqual({
      date: "2026-11-15",
      week: {
        isoWeek: "2026-W46",
        from: "2026-11-09",
        to: "2026-11-15",
        sessions: 0,
        target: 3,
      },
      recentWorkouts: [],
      exercises: [],
    });
  });

  it("counts the sessions of the week against the target of the goals", async () => {
    await goals.save({ ...EMPTY_GOALS, weeklyGymSessions: 4 });
    await addWorkout({ day: "2026-11-08", sets: typicalSets() });
    await addWorkout({ day: "2026-11-09", sets: typicalSets() });
    await addWorkout({ day: "2026-11-11", sets: repsSets("pushUp", 2, 8) });
    await addWorkout({ day: "2026-11-13", sets: repsSets("pushUp", 1, 8) });
    await addWorkout({ day: "2026-11-13", sets: repsSets("crunch", 2, 10) });

    expect((await overview()).week).toMatchObject({ sessions: 2, target: 4 });
  });

  it("lists the ten latest workouts, the most recent first", async () => {
    for (let dayOfMonth = 1; dayOfMonth <= 12; dayOfMonth++) {
      await addWorkout({
        day: `2026-11-${String(dayOfMonth).padStart(2, "0")}`,
        sets: repsSets("pushUp", 3, 8),
      });
    }

    const { recentWorkouts } = await overview();

    expect(recentWorkouts).toHaveLength(10);
    expect(recentWorkouts[0]?.day).toBe("2026-11-12");
    expect(recentWorkouts[9]?.day).toBe("2026-11-03");
  });

  it("gives each exercise done its best set and twelve weeks of volume", async () => {
    await addWorkout({ day: "2026-11-04", sets: typicalSets() });
    await addWorkout({
      day: "2026-11-13",
      sets: [
        ...repsSets("dumbbellBicepsCurl", 2, 10, 12),
        ...repsSets("dumbbellBicepsCurl", 1, 8, 12),
        ...repsSets("pushUp", 1, 11),
        { exerciseId: id("plank"), seconds: 55 },
      ],
    });

    const { exercises } = await overview();

    expect(
      exercises.map(({ exercise, lastDay, bestSet, volumeUnit, weeks }) => [
        exercise.name,
        lastDay,
        [bestSet.day, bestSet.reps, bestSet.seconds, bestSet.weightKg],
        volumeUnit,
        weeks.length,
        weeks.slice(-2).map((week) => [week.isoWeek, week.volume, week.sets]),
      ]),
    ).toEqual([
      [
        "Push-up",
        "2026-11-13",
        ["2026-11-13", 11, null, null],
        "reps",
        12,
        [
          ["2026-W45", 24, 3],
          ["2026-W46", 11, 1],
        ],
      ],
      [
        "Dumbbell biceps curl",
        "2026-11-13",
        ["2026-11-13", 10, null, 12],
        "kg",
        12,
        [
          ["2026-W45", 600, 3],
          ["2026-W46", 672, 3],
        ],
      ],
      [
        "Plank",
        "2026-11-13",
        ["2026-11-13", null, 55, null],
        "seconds",
        12,
        [
          ["2026-W45", 0, 0],
          ["2026-W46", 55, 1],
        ],
      ],
      [
        "Crunch",
        "2026-11-04",
        ["2026-11-04", 10, null, null],
        "reps",
        12,
        [
          ["2026-W45", 30, 3],
          ["2026-W46", 0, 0],
        ],
      ],
    ]);
  });

  it("answers for an earlier date and refuses a future one", async () => {
    await addWorkout({ day: "2026-11-04", sets: typicalSets() });
    await addWorkout({ day: "2026-11-13", sets: typicalSets() });

    const earlier = await overview("?date=2026-11-08");

    expect(earlier.week).toMatchObject({ isoWeek: "2026-W45", sessions: 1 });
    expect(earlier.recentWorkouts.map((workout) => workout.day)).toEqual([
      "2026-11-04",
    ]);
    await request(api.server)
      .get("/api/gym/overview?date=2026-11-16")
      .expect(400);
  });
});
