import {
  GYM_SESSION_MIN_SETS,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  gymExerciseInputSchema,
  gymRoutineInputSchema,
  gymWorkoutInputSchema,
  type ApiErrorResponse,
  type CalendarDateText,
  type GymDayResponse,
  type GymExercise,
  type GymExerciseProgress,
  type GymOverviewResponse,
  type GymRoutine,
  type GymRoutineFields,
  type GymRoutineSession,
  type GymSet,
  type GymSetAmounts,
  type GymVolumeUnit,
  type GymWorkout,
  type GymWorkoutFields,
} from "@lifeos/contracts";
import { addDays, isoWeekOf, isoWeekStart } from "../src/data";
import { BUILT_IN_EXERCISES } from "./gym-fixtures";

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

interface StoredRoutine {
  readonly id: number;
  fields: GymRoutineFields;
}

interface StoredWorkout {
  readonly id: number;
  day: CalendarDateText;
  fields: GymWorkoutFields;
}

const NO_CONTENT: Answer = { status: 204, body: undefined };
const DAYS_PER_WEEK = 7;
const VOLUME_WEEKS = 12;
const RECENT_WORKOUTS = 10;
const SIDES = 2;

const NOT_FOUND: Answer = {
  status: 404,
  body: {
    error: {
      code: "not_found",
      message: "The requested resource does not exist",
      issues: [],
    },
  } satisfies ApiErrorResponse,
};

function refusal(path: string, message: string): Answer {
  return {
    status: 400,
    body: {
      error: {
        code: "validation_failed",
        message: "The request is invalid",
        issues: [{ path, message }],
      },
    } satisfies ApiErrorResponse,
  };
}

function repetitionsOf(exercise: GymExercise, set: GymSetAmounts): number {
  const reps = set.reps ?? 0;
  return exercise.measure === "reps_per_side" ? reps * SIDES : reps;
}

function loadOf(exercise: GymExercise, set: GymSetAmounts): number {
  return exercise.load === "weighted"
    ? repetitionsOf(exercise, set) * (set.weightKg ?? 0)
    : 0;
}

function unitOf(exercise: GymExercise): GymVolumeUnit {
  if (exercise.measure === "seconds") {
    return "seconds";
  }
  return exercise.load === "weighted" ? "kg" : "reps";
}

function volumeOf(exercise: GymExercise, set: GymSetAmounts): number {
  switch (unitOf(exercise)) {
    case "seconds":
      return set.seconds ?? 0;
    case "kg":
      return loadOf(exercise, set);
    case "reps":
      return repetitionsOf(exercise, set);
  }
}

function betterSet(
  exercise: GymExercise,
  candidate: GymSetAmounts,
  best: GymSetAmounts,
): boolean {
  const weight = (candidate.weightKg ?? 0) - (best.weightKg ?? 0);
  if (weight !== 0) {
    return weight > 0;
  }
  return exercise.measure === "seconds"
    ? (candidate.seconds ?? 0) > (best.seconds ?? 0)
    : (candidate.reps ?? 0) > (best.reps ?? 0);
}

export class FakeGymApi {
  exercises: GymExercise[] = BUILT_IN_EXERCISES.map((exercise) => ({
    ...exercise,
    inUse: false,
  }));
  weeklyTarget = WEEKLY_GYM_SESSIONS_DEFAULT;
  failingRoutes: string[] = [];
  private routines: StoredRoutine[] = [];
  private workouts: StoredWorkout[] = [];
  private nextId = 100;

  constructor(private readonly today: () => CalendarDateText) {}

  addRoutine(fields: unknown): GymRoutine {
    const routine = {
      id: this.nextId++,
      fields: gymRoutineInputSchema.parse(fields),
    };
    this.routines.push(routine);
    return this.routineOf(routine);
  }

  addWorkout(fields: unknown): GymWorkout {
    const parsed = gymWorkoutInputSchema.parse(fields);
    const workout = {
      id: this.nextId++,
      day: parsed.day ?? this.today(),
      fields: parsed,
    };
    this.workouts.push(workout);
    return this.workoutOf(workout);
  }

  storedWorkouts(): readonly GymWorkout[] {
    return this.workouts.map((workout) => this.workoutOf(workout));
  }

  storedRoutines(): readonly GymRoutine[] {
    return this.routines.map((routine) => this.routineOf(routine));
  }

  route(
    method: string,
    path: string,
    _query: URLSearchParams,
    body: unknown,
  ): Answer | null {
    if (!path.startsWith("/gym/")) {
      return null;
    }
    if (this.failingRoutes.includes(`${method} ${path}`)) {
      return { status: 500, body: { error: { code: "internal_error" } } };
    }
    const [, , collection, id, action] = path.split("/");
    const recordId = id === undefined ? undefined : Number(id);
    switch (collection) {
      case "exercises":
        return this.exerciseRoute(method, recordId, body);
      case "routines":
        return id === "order"
          ? this.orderRoutines(body)
          : this.routineRoute(method, recordId, action, body);
      case "workouts":
        return this.workoutRoute(method, recordId, body);
      case "days":
        return { status: 200, body: this.day(id ?? this.today()) };
      case "overview":
        return { status: 200, body: this.overview() };
      default:
        return NOT_FOUND;
    }
  }

  private exercise(id: number): GymExercise {
    const exercise = this.exercises.find((candidate) => candidate.id === id);
    if (exercise === undefined) {
      throw new Error(`The fake gym has no exercise ${String(id)}`);
    }
    return { ...exercise, inUse: this.isUsed(id) };
  }

  private isUsed(id: number): boolean {
    return (
      this.routines.some((routine) =>
        routine.fields.exercises.some((planned) => planned.exerciseId === id),
      ) ||
      this.workouts.some((workout) =>
        workout.fields.sets.some((set) => set.exerciseId === id),
      )
    );
  }

  private routineOf({ id, fields }: StoredRoutine): GymRoutine {
    const last = this.lastWorkoutOf(id);
    return {
      id,
      name: fields.name,
      restSeconds: fields.restSeconds,
      exercises: fields.exercises.map(({ exerciseId, ...planned }) => ({
        exercise: this.exercise(exerciseId),
        ...planned,
      })),
      lastWorkoutDay: last?.day ?? null,
    };
  }

  private lastWorkoutOf(routineId: number): StoredWorkout | undefined {
    return this.workouts
      .filter((workout) => workout.fields.routineId === routineId)
      .sort(
        (left, right) =>
          right.day.localeCompare(left.day) || right.id - left.id,
      )[0];
  }

  private workoutOf({ id, day, fields }: StoredWorkout): GymWorkout {
    const sets: GymSet[] = fields.sets.map(({ exerciseId, ...amounts }) => ({
      exercise: this.exercise(exerciseId),
      ...amounts,
    }));
    return {
      id,
      day,
      routineId: fields.routineId,
      routineName:
        this.routines.find((routine) => routine.id === fields.routineId)?.fields
          .name ?? null,
      start: fields.start,
      durationSeconds: fields.durationSeconds,
      notes: fields.notes,
      sets,
      totals: {
        exercises: new Set(sets.map((set) => set.exercise.id)).size,
        sets: sets.length,
        reps: sets.reduce(
          (sum, set) => sum + repetitionsOf(set.exercise, set),
          0,
        ),
        holdSeconds: sets.reduce((sum, set) => sum + (set.seconds ?? 0), 0),
        loadKg: sets.reduce((sum, set) => sum + loadOf(set.exercise, set), 0),
      },
    };
  }

  private exerciseRoute(
    method: string,
    id: number | undefined,
    body: unknown,
  ): Answer {
    if (method === "GET") {
      return {
        status: 200,
        body: {
          exercises: this.exercises.map((exercise) =>
            this.exercise(exercise.id),
          ),
        },
      };
    }
    if (method === "DELETE") {
      this.exercises = this.exercises.filter((exercise) => exercise.id !== id);
      return NO_CONTENT;
    }
    const input = gymExerciseInputSchema.parse(body);
    if (
      this.exercises.some(
        (exercise) =>
          exercise.id !== id &&
          exercise.name.toLowerCase() === input.name.toLowerCase(),
      )
    ) {
      return refusal("name", "another exercise already has this name");
    }
    if (method === "POST") {
      const exercise: GymExercise = {
        id: this.nextId++,
        ...input,
        builtIn: null,
        figure: null,
        inUse: false,
      };
      this.exercises.push(exercise);
      return { status: 201, body: exercise };
    }
    this.exercises = this.exercises.map((exercise) =>
      exercise.id === id ? { ...exercise, ...input } : exercise,
    );
    return id === undefined
      ? NOT_FOUND
      : { status: 200, body: this.exercise(id) };
  }

  private orderRoutines(body: unknown): Answer {
    const { routineIds } = body as { routineIds: number[] };
    this.routines = [...this.routines].sort(
      (left, right) =>
        routineIds.indexOf(left.id) - routineIds.indexOf(right.id),
    );
    return { status: 200, body: { routines: this.storedRoutines() } };
  }

  private routineRoute(
    method: string,
    id: number | undefined,
    action: string | undefined,
    body: unknown,
  ): Answer {
    if (method === "GET" && id === undefined) {
      return { status: 200, body: { routines: this.storedRoutines() } };
    }
    if (method === "POST") {
      return { status: 201, body: this.addRoutine(body) };
    }
    const routine = this.routines.find((candidate) => candidate.id === id);
    if (routine === undefined) {
      return NOT_FOUND;
    }
    if (method === "GET" && action === "session") {
      return { status: 200, body: this.session(routine) };
    }
    if (method === "DELETE") {
      this.routines = this.routines.filter(
        (candidate) => candidate !== routine,
      );
      for (const workout of this.workouts) {
        if (workout.fields.routineId === routine.id) {
          workout.fields = { ...workout.fields, routineId: null };
        }
      }
      return NO_CONTENT;
    }
    routine.fields = gymRoutineInputSchema.parse(body);
    return { status: 200, body: this.routineOf(routine) };
  }

  private session(routine: StoredRoutine): GymRoutineSession {
    const last = this.lastWorkoutOf(routine.id);
    return {
      routineId: routine.id,
      name: routine.fields.name,
      restSeconds: routine.fields.restSeconds,
      lastWorkoutDay: last?.day ?? null,
      exercises: routine.fields.exercises.map(
        ({ exerciseId, sets, ...planned }) => {
          const lastSets = (last?.fields.sets ?? [])
            .filter((set) => set.exerciseId === exerciseId)
            .map(({ reps, seconds, weightKg }) => ({
              reps,
              seconds,
              weightKg,
            }));
          return {
            exercise: this.exercise(exerciseId),
            fromLastWorkout: lastSets.length > 0,
            sets:
              lastSets.length > 0
                ? lastSets
                : Array.from({ length: sets }, () => ({ ...planned })),
          };
        },
      ),
    };
  }

  private workoutRoute(
    method: string,
    id: number | undefined,
    body: unknown,
  ): Answer {
    if (method === "POST") {
      return { status: 201, body: this.addWorkout(body) };
    }
    const workout = this.workouts.find((candidate) => candidate.id === id);
    if (workout === undefined) {
      return NOT_FOUND;
    }
    if (method === "DELETE") {
      this.workouts = this.workouts.filter(
        (candidate) => candidate !== workout,
      );
      return NO_CONTENT;
    }
    const fields = gymWorkoutInputSchema.parse(body);
    workout.fields = fields;
    workout.day = fields.day ?? workout.day;
    return { status: 200, body: this.workoutOf(workout) };
  }

  private day(date: CalendarDateText): GymDayResponse {
    const workouts = this.workouts
      .filter((workout) => workout.day === date)
      .map((workout) => this.workoutOf(workout));
    const sets = workouts.flatMap((workout) => workout.sets);
    return {
      date,
      workouts,
      summary: {
        workouts: workouts.length,
        exercises: new Set(sets.map((set) => set.exercise.id)).size,
        sets: sets.length,
        session: sets.length >= GYM_SESSION_MIN_SETS,
      },
    };
  }

  private setsOn(day: CalendarDateText): number {
    return this.workouts
      .filter((workout) => workout.day === day)
      .reduce((sum, workout) => sum + workout.fields.sets.length, 0);
  }

  private progress(): GymExerciseProgress[] {
    const today = this.today();
    const lastMonday = isoWeekStart(isoWeekOf(today));
    return this.exercises.flatMap((stored) => {
      const exercise = this.exercise(stored.id);
      const sets = this.workouts.flatMap((workout) =>
        workout.fields.sets
          .filter((set) => set.exerciseId === exercise.id)
          .map(({ reps, seconds, weightKg }) => ({
            day: workout.day,
            reps,
            seconds,
            weightKg,
          })),
      );
      const [first, ...others] = sets;
      if (first === undefined) {
        return [];
      }
      return [
        {
          exercise,
          lastDay:
            sets
              .map((set) => set.day)
              .sort()
              .at(-1) ?? first.day,
          bestSet: others.reduce(
            (best, set) => (betterSet(exercise, set, best) ? set : best),
            first,
          ),
          volumeUnit: unitOf(exercise),
          weeks: Array.from({ length: VOLUME_WEEKS }, (_, index) => {
            const from = addDays(
              lastMonday,
              (index - VOLUME_WEEKS + 1) * DAYS_PER_WEEK,
            );
            const to = addDays(from, DAYS_PER_WEEK - 1);
            const within = sets.filter(
              (set) => set.day >= from && set.day <= to,
            );
            return {
              isoWeek: isoWeekOf(from),
              from,
              to,
              volume: within.reduce(
                (sum, set) => sum + volumeOf(exercise, set),
                0,
              ),
              sets: within.length,
            };
          }),
        },
      ];
    });
  }

  private overview(): GymOverviewResponse {
    const today = this.today();
    const from = isoWeekStart(isoWeekOf(today));
    const weekDays = Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
      addDays(from, index),
    );
    return {
      date: today,
      week: {
        isoWeek: isoWeekOf(today),
        from,
        to: addDays(from, DAYS_PER_WEEK - 1),
        sessions: weekDays.filter(
          (day) => this.setsOn(day) >= GYM_SESSION_MIN_SETS,
        ).length,
        target: this.weeklyTarget,
      },
      recentWorkouts: [...this.workouts]
        .sort(
          (left, right) =>
            right.day.localeCompare(left.day) || right.id - left.id,
        )
        .slice(0, RECENT_WORKOUTS)
        .map((workout) => this.workoutOf(workout)),
      exercises: this.progress().sort(
        (left, right) =>
          right.lastDay.localeCompare(left.lastDay) ||
          left.exercise.id - right.exercise.id,
      ),
    };
  }
}
