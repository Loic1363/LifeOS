import type {
  GymRepository,
  StoredExercise,
  StoredRoutine,
} from "../../application/gym/gym-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type ExerciseDetails,
  type GymLoad,
  type GymMeasure,
  normalizeExerciseName,
} from "../../domain/gym/exercise.js";
import type { DaySets } from "../../domain/gym/gym-session.js";
import type { RoutineDetails } from "../../domain/gym/routine.js";
import type { SetAmounts } from "../../domain/gym/set-amounts.js";
import {
  type Workout,
  type WorkoutDetails,
  lastWorkout,
} from "../../domain/gym/workout.js";
import {
  fromDateColumn,
  fromDecimalColumn,
  toDateColumn,
} from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

type DecimalColumn = { toString(): string } | null;

interface AmountColumns {
  readonly reps: number | null;
  readonly seconds: number | null;
  readonly weightKg: DecimalColumn;
}

interface ExerciseRow {
  readonly id: number;
  readonly name: string;
  readonly measure: GymMeasure;
  readonly load: GymLoad;
  readonly builtInKey: string | null;
  readonly figure: string | null;
  readonly _count: { readonly routineExercises: number; readonly sets: number };
}

interface RoutineRow {
  readonly id: number;
  readonly name: string;
  readonly restSeconds: number;
  readonly exercises: readonly (AmountColumns & {
    readonly exerciseId: number;
    readonly sets: number;
  })[];
  readonly workouts: readonly { readonly logDay: Date }[];
}

interface WorkoutRow {
  readonly id: number;
  readonly logDay: Date;
  readonly routineId: number | null;
  readonly startMinute: number | null;
  readonly durationSeconds: number | null;
  readonly notes: string | null;
  readonly sets: readonly (AmountColumns & { readonly exerciseId: number })[];
}

const FIRST_POSITION = 0;

const EXERCISE_USES = {
  _count: { select: { routineExercises: true, sets: true } },
} as const;

const ROUTINE_PARTS = {
  exercises: { orderBy: { position: "asc" } },
  workouts: {
    select: { logDay: true },
    orderBy: { logDay: "desc" },
    take: 1,
  },
} as const;

const WORKOUT_PARTS = {
  sets: { orderBy: { position: "asc" } },
} as const;

const WORKOUT_ORDER = [
  { logDay: "asc" },
  { startMinute: { sort: "asc", nulls: "last" } },
  { id: "asc" },
] as const;

function amountsOf(row: AmountColumns): SetAmounts {
  return {
    reps: row.reps,
    seconds: row.seconds,
    weightKg: fromDecimalColumn(row.weightKg),
  };
}

function toExercise(row: ExerciseRow): StoredExercise {
  return {
    id: row.id,
    name: row.name,
    measure: row.measure,
    load: row.load,
    builtInKey: row.builtInKey,
    figure: row.figure,
    inUse: row._count.routineExercises + row._count.sets > 0,
  };
}

function toRoutine(row: RoutineRow): StoredRoutine {
  const last = row.workouts[0];
  return {
    id: row.id,
    name: row.name,
    restSeconds: row.restSeconds,
    exercises: row.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      sets: exercise.sets,
      ...amountsOf(exercise),
    })),
    lastWorkoutDay: last === undefined ? null : fromDateColumn(last.logDay),
  };
}

function toWorkout(row: WorkoutRow): Workout {
  return {
    id: row.id,
    day: fromDateColumn(row.logDay),
    routineId: row.routineId,
    startMinute: row.startMinute,
    durationSeconds: row.durationSeconds,
    notes: row.notes,
    sets: row.sets.map((set) => ({
      exerciseId: set.exerciseId,
      ...amountsOf(set),
    })),
  };
}

function exerciseColumns(details: ExerciseDetails) {
  return {
    name: details.name,
    normalizedName: normalizeExerciseName(details.name),
    measure: details.measure,
    load: details.load,
  };
}

function workoutColumns(details: WorkoutDetails) {
  return {
    logDay: toDateColumn(details.day),
    routineId: details.routineId,
    startMinute: details.startMinute,
    durationSeconds: details.durationSeconds,
    notes: details.notes,
  };
}

async function writeRoutineExercises(
  transaction: Prisma.TransactionClient,
  routineId: number,
  details: RoutineDetails,
): Promise<void> {
  await transaction.gymRoutineExercise.deleteMany({ where: { routineId } });
  await transaction.gymRoutineExercise.createMany({
    data: details.exercises.map((exercise, position) => ({
      routineId,
      position,
      exerciseId: exercise.exerciseId,
      sets: exercise.sets,
      reps: exercise.reps,
      seconds: exercise.seconds,
      weightKg: exercise.weightKg,
    })),
  });
}

async function writeSets(
  transaction: Prisma.TransactionClient,
  workoutId: number,
  details: WorkoutDetails,
): Promise<void> {
  await transaction.gymSet.deleteMany({ where: { workoutId } });
  await transaction.gymSet.createMany({
    data: details.sets.map((set, position) => ({
      workoutId,
      position,
      exerciseId: set.exerciseId,
      reps: set.reps,
      seconds: set.seconds,
      weightKg: set.weightKg,
    })),
  });
}

export class PrismaGymRepository implements GymRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listExercises(): Promise<readonly StoredExercise[]> {
    const rows = await this.prisma.gymExercise.findMany({
      include: EXERCISE_USES,
      orderBy: { id: "asc" },
    });
    return rows.map(toExercise);
  }

  async addExercise(details: ExerciseDetails): Promise<StoredExercise> {
    const row = await this.prisma.gymExercise.create({
      data: exerciseColumns(details),
      include: EXERCISE_USES,
    });
    return toExercise(row);
  }

  async updateExercise(
    id: number,
    details: ExerciseDetails,
  ): Promise<StoredExercise | null> {
    const updated = await this.prisma.gymExercise.updateMany({
      where: { id, builtInKey: null },
      data: exerciseColumns(details),
    });
    if (updated.count === 0) {
      return null;
    }
    const row = await this.prisma.gymExercise.findUnique({
      where: { id },
      include: EXERCISE_USES,
    });
    return row === null ? null : toExercise(row);
  }

  async removeExercise(id: number): Promise<boolean> {
    const removed = await this.prisma.gymExercise.deleteMany({
      where: {
        id,
        builtInKey: null,
        routineExercises: { none: {} },
        sets: { none: {} },
      },
    });
    return removed.count > 0;
  }

  async listRoutines(): Promise<readonly StoredRoutine[]> {
    const rows = await this.prisma.gymRoutine.findMany({
      include: ROUTINE_PARTS,
      orderBy: [{ position: "asc" }, { id: "asc" }],
    });
    return rows.map(toRoutine);
  }

  async findRoutine(id: number): Promise<StoredRoutine | null> {
    const row = await this.prisma.gymRoutine.findUnique({
      where: { id },
      include: ROUTINE_PARTS,
    });
    return row === null ? null : toRoutine(row);
  }

  async addRoutine(details: RoutineDetails): Promise<StoredRoutine> {
    const id = await this.prisma.$transaction(async (transaction) => {
      const last = await transaction.gymRoutine.aggregate({
        _max: { position: true },
      });
      const routine = await transaction.gymRoutine.create({
        data: {
          name: details.name,
          restSeconds: details.restSeconds,
          position: (last._max.position ?? FIRST_POSITION - 1) + 1,
        },
      });
      await writeRoutineExercises(transaction, routine.id, details);
      return routine.id;
    });
    return this.requireRoutine(id);
  }

  async updateRoutine(
    id: number,
    details: RoutineDetails,
  ): Promise<StoredRoutine | null> {
    const found = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.gymRoutine.updateMany({
        where: { id },
        data: { name: details.name, restSeconds: details.restSeconds },
      });
      if (updated.count === 0) {
        return false;
      }
      await writeRoutineExercises(transaction, id, details);
      return true;
    });
    return found ? this.findRoutine(id) : null;
  }

  async removeRoutine(id: number): Promise<boolean> {
    const removed = await this.prisma.gymRoutine.deleteMany({ where: { id } });
    return removed.count > 0;
  }

  async orderRoutines(routineIds: readonly number[]): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      for (const [position, id] of routineIds.entries()) {
        await transaction.gymRoutine.updateMany({
          where: { id },
          data: { position },
        });
      }
    });
  }

  async findWorkout(id: number): Promise<Workout | null> {
    const row = await this.prisma.gymWorkout.findUnique({
      where: { id },
      include: WORKOUT_PARTS,
    });
    return row === null ? null : toWorkout(row);
  }

  async findWorkoutsBetween(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly Workout[]> {
    const rows = await this.prisma.gymWorkout.findMany({
      where: { logDay: { gte: toDateColumn(from), lte: toDateColumn(to) } },
      include: WORKOUT_PARTS,
      orderBy: [...WORKOUT_ORDER],
    });
    return rows.map(toWorkout);
  }

  async findWorkoutsUntil(date: CalendarDate): Promise<readonly Workout[]> {
    const rows = await this.prisma.gymWorkout.findMany({
      where: { logDay: { lte: toDateColumn(date) } },
      include: WORKOUT_PARTS,
      orderBy: [...WORKOUT_ORDER],
    });
    return rows.map(toWorkout);
  }

  async findLastWorkoutOfRoutine(routineId: number): Promise<Workout | null> {
    const latest = await this.prisma.gymWorkout.findFirst({
      where: { routineId },
      select: { logDay: true },
      orderBy: { logDay: "desc" },
    });
    if (latest === null) {
      return null;
    }
    const rows = await this.prisma.gymWorkout.findMany({
      where: { routineId, logDay: latest.logDay },
      include: WORKOUT_PARTS,
    });
    return lastWorkout(rows.map(toWorkout));
  }

  async addWorkout(details: WorkoutDetails): Promise<Workout> {
    const id = await this.prisma.$transaction(async (transaction) => {
      const workout = await transaction.gymWorkout.create({
        data: workoutColumns(details),
      });
      await writeSets(transaction, workout.id, details);
      return workout.id;
    });
    return this.requireWorkout(id);
  }

  async updateWorkout(
    id: number,
    details: WorkoutDetails,
  ): Promise<Workout | null> {
    const found = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.gymWorkout.updateMany({
        where: { id },
        data: workoutColumns(details),
      });
      if (updated.count === 0) {
        return false;
      }
      await writeSets(transaction, id, details);
      return true;
    });
    return found ? this.findWorkout(id) : null;
  }

  async removeWorkout(id: number): Promise<boolean> {
    const removed = await this.prisma.gymWorkout.deleteMany({ where: { id } });
    return removed.count > 0;
  }

  async countSetsPerDay(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly DaySets[]> {
    const rows = await this.prisma.gymWorkout.findMany({
      where: { logDay: { gte: toDateColumn(from), lte: toDateColumn(to) } },
      select: { logDay: true, _count: { select: { sets: true } } },
      orderBy: { logDay: "asc" },
    });
    const days = new Map<number, DaySets>();
    for (const row of rows) {
      const key = row.logDay.getTime();
      days.set(key, {
        date: fromDateColumn(row.logDay),
        sets: (days.get(key)?.sets ?? 0) + row._count.sets,
      });
    }
    return [...days.values()];
  }

  async holdsRecords(): Promise<boolean> {
    const workouts = await this.prisma.gymWorkout.count();
    const routines = await this.prisma.gymRoutine.count();
    const customExercises = await this.prisma.gymExercise.count({
      where: { builtInKey: null },
    });
    return workouts + routines + customExercises > 0;
  }

  async removeAll(): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.gymWorkout.deleteMany();
      await transaction.gymRoutine.deleteMany();
      await transaction.gymExercise.deleteMany({ where: { builtInKey: null } });
    });
  }

  private async requireRoutine(id: number): Promise<StoredRoutine> {
    const routine = await this.findRoutine(id);
    if (routine === null) {
      throw new Error(`Routine ${String(id)} disappeared while it was saved`);
    }
    return routine;
  }

  private async requireWorkout(id: number): Promise<Workout> {
    const workout = await this.findWorkout(id);
    if (workout === null) {
      throw new Error(`Workout ${String(id)} disappeared while it was saved`);
    }
    return workout;
  }
}
