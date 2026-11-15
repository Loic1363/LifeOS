import { z } from "zod";
import {
  calendarDateSchema,
  isoWeekSchema,
  timeOfDaySchema,
} from "../common/calendar.js";

export const GYM_MEASURES = ["reps", "reps_per_side", "seconds"] as const;
export const GYM_LOADS = ["bodyweight", "weighted"] as const;
export const GYM_FIGURES = [
  "pushUp",
  "elevatedPushUp",
  "squat",
  "curl",
  "plank",
  "crunch",
] as const;
export const GYM_BUILT_IN_EXERCISES = [
  "pushUp",
  "elevatedPushUp",
  "bodyweightSquat",
  "dumbbellBicepsCurl",
  "plank",
  "crunch",
] as const;
export const GYM_VOLUME_UNITS = ["kg", "reps", "seconds"] as const;

export const GYM_SESSION_MIN_SETS = 3;
export const GYM_EXERCISE_NAME_MIN_LENGTH = 1;
export const GYM_EXERCISE_NAME_MAX_LENGTH = 60;
export const GYM_ROUTINE_NAME_MIN_LENGTH = 1;
export const GYM_ROUTINE_NAME_MAX_LENGTH = 60;
export const GYM_ROUTINE_EXERCISES_MIN = 1;
export const GYM_ROUTINE_EXERCISES_MAX = 20;
export const GYM_ROUTINES_MAX = 50;
export const GYM_PLANNED_SETS_MIN = 1;
export const GYM_PLANNED_SETS_MAX = 20;
export const GYM_REPS_MIN = 1;
export const GYM_REPS_MAX = 999;
export const GYM_SECONDS_MIN = 1;
export const GYM_SECONDS_MAX = 3600;
export const GYM_WEIGHT_KG_MIN = 0.25;
export const GYM_WEIGHT_KG_MAX = 500;
export const GYM_WEIGHT_KG_STEP = 0.25;
export const GYM_REST_SECONDS_MIN = 5;
export const GYM_REST_SECONDS_MAX = 600;
export const GYM_REST_SECONDS_DEFAULT = 60;
export const GYM_WORKOUT_SETS_MIN = 1;
export const GYM_WORKOUT_SETS_MAX = 200;
export const GYM_WORKOUT_NOTES_MAX_LENGTH = 500;
export const GYM_DURATION_SECONDS_MIN = 1;
export const GYM_DURATION_SECONDS_MAX = 86400;
export const GYM_RECENT_WORKOUTS = 10;
export const GYM_VOLUME_WEEKS = 12;

const recordIdSchema = z.int().min(1);
const countSchema = z.int().min(0);

export const gymMeasureSchema = z.enum(GYM_MEASURES);
export const gymLoadSchema = z.enum(GYM_LOADS);
export const gymFigureSchema = z.enum(GYM_FIGURES);
export const gymBuiltInExerciseSchema = z.enum(GYM_BUILT_IN_EXERCISES);
export const gymVolumeUnitSchema = z.enum(GYM_VOLUME_UNITS);

export const gymRepsSchema = z.int().min(GYM_REPS_MIN).max(GYM_REPS_MAX);
export const gymSecondsSchema = z
  .int()
  .min(GYM_SECONDS_MIN)
  .max(GYM_SECONDS_MAX);
export const gymWeightKgSchema = z
  .number()
  .min(GYM_WEIGHT_KG_MIN)
  .max(GYM_WEIGHT_KG_MAX)
  .multipleOf(GYM_WEIGHT_KG_STEP);
export const gymRestSecondsSchema = z
  .int()
  .min(GYM_REST_SECONDS_MIN)
  .max(GYM_REST_SECONDS_MAX);
export const gymDurationSecondsSchema = z
  .int()
  .min(GYM_DURATION_SECONDS_MIN)
  .max(GYM_DURATION_SECONDS_MAX);

export const gymExerciseInputSchema = z.strictObject({
  name: z
    .string()
    .min(GYM_EXERCISE_NAME_MIN_LENGTH)
    .max(GYM_EXERCISE_NAME_MAX_LENGTH),
  measure: gymMeasureSchema,
  load: gymLoadSchema,
});

export const gymExerciseSchema = z.strictObject({
  id: recordIdSchema,
  name: z.string().min(GYM_EXERCISE_NAME_MIN_LENGTH),
  measure: gymMeasureSchema,
  load: gymLoadSchema,
  builtIn: gymBuiltInExerciseSchema.nullable(),
  figure: gymFigureSchema.nullable(),
  inUse: z.boolean(),
});

export const gymExercisesResponseSchema = z.strictObject({
  exercises: z.array(gymExerciseSchema),
});

const amountInputFields = {
  reps: gymRepsSchema.nullable().default(null),
  seconds: gymSecondsSchema.nullable().default(null),
  weightKg: gymWeightKgSchema.nullable().default(null),
};

const amountFields = {
  reps: gymRepsSchema.nullable(),
  seconds: gymSecondsSchema.nullable(),
  weightKg: gymWeightKgSchema.nullable(),
};

export const gymSetAmountsSchema = z.strictObject(amountFields);

export const gymRoutineExerciseInputSchema = z.strictObject({
  exerciseId: recordIdSchema,
  sets: z.int().min(GYM_PLANNED_SETS_MIN).max(GYM_PLANNED_SETS_MAX),
  ...amountInputFields,
});

export const gymRoutineInputSchema = z.strictObject({
  name: z
    .string()
    .min(GYM_ROUTINE_NAME_MIN_LENGTH)
    .max(GYM_ROUTINE_NAME_MAX_LENGTH),
  restSeconds: gymRestSecondsSchema.default(GYM_REST_SECONDS_DEFAULT),
  exercises: z
    .array(gymRoutineExerciseInputSchema)
    .min(GYM_ROUTINE_EXERCISES_MIN)
    .max(GYM_ROUTINE_EXERCISES_MAX),
});

export const gymRoutineExerciseSchema = z.strictObject({
  exercise: gymExerciseSchema,
  sets: z.int().min(GYM_PLANNED_SETS_MIN).max(GYM_PLANNED_SETS_MAX),
  ...amountFields,
});

export const gymRoutineSchema = z.strictObject({
  id: recordIdSchema,
  name: z.string().min(GYM_ROUTINE_NAME_MIN_LENGTH),
  restSeconds: gymRestSecondsSchema,
  exercises: z.array(gymRoutineExerciseSchema),
  lastWorkoutDay: calendarDateSchema.nullable(),
});

export const gymRoutinesResponseSchema = z.strictObject({
  routines: z.array(gymRoutineSchema),
});

export const gymRoutineOrderInputSchema = z.strictObject({
  routineIds: z.array(recordIdSchema).max(GYM_ROUTINES_MAX),
});

export const gymSessionExerciseSchema = z.strictObject({
  exercise: gymExerciseSchema,
  fromLastWorkout: z.boolean(),
  sets: z.array(gymSetAmountsSchema),
});

export const gymRoutineSessionSchema = z.strictObject({
  routineId: recordIdSchema,
  name: z.string().min(GYM_ROUTINE_NAME_MIN_LENGTH),
  restSeconds: gymRestSecondsSchema,
  lastWorkoutDay: calendarDateSchema.nullable(),
  exercises: z.array(gymSessionExerciseSchema),
});

export const gymSetInputSchema = z.strictObject({
  exerciseId: recordIdSchema,
  ...amountInputFields,
});

export const gymWorkoutInputSchema = z.strictObject({
  day: calendarDateSchema.optional(),
  routineId: recordIdSchema.nullable().default(null),
  start: timeOfDaySchema.nullable().default(null),
  durationSeconds: gymDurationSecondsSchema.nullable().default(null),
  notes: z.string().max(GYM_WORKOUT_NOTES_MAX_LENGTH).nullable().default(null),
  sets: z
    .array(gymSetInputSchema)
    .min(GYM_WORKOUT_SETS_MIN)
    .max(GYM_WORKOUT_SETS_MAX),
});

export const gymSetSchema = z.strictObject({
  exercise: gymExerciseSchema,
  ...amountFields,
});

export const gymWorkoutTotalsSchema = z.strictObject({
  exercises: countSchema,
  sets: countSchema,
  reps: countSchema,
  holdSeconds: countSchema,
  loadKg: z.number().min(0),
});

export const gymWorkoutSchema = z.strictObject({
  id: recordIdSchema,
  day: calendarDateSchema,
  routineId: recordIdSchema.nullable(),
  routineName: z.string().min(1).nullable(),
  start: timeOfDaySchema.nullable(),
  durationSeconds: gymDurationSecondsSchema.nullable(),
  notes: z.string().min(1).nullable(),
  sets: z.array(gymSetSchema),
  totals: gymWorkoutTotalsSchema,
});

export const gymDayPathSchema = z.strictObject({
  date: calendarDateSchema,
});

export const gymDaySummarySchema = z.strictObject({
  workouts: countSchema,
  exercises: countSchema,
  sets: countSchema,
  session: z.boolean(),
});

export const gymDayResponseSchema = z.strictObject({
  date: calendarDateSchema,
  workouts: z.array(gymWorkoutSchema),
  summary: gymDaySummarySchema,
});

export const gymOverviewQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
});

export const gymWeekSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  sessions: countSchema,
  target: z.int().min(1),
});

export const gymBestSetSchema = z.strictObject({
  day: calendarDateSchema,
  ...amountFields,
});

export const gymWeekVolumeSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  volume: z.number().min(0),
  sets: countSchema,
});

export const gymExerciseProgressSchema = z.strictObject({
  exercise: gymExerciseSchema,
  lastDay: calendarDateSchema,
  bestSet: gymBestSetSchema,
  volumeUnit: gymVolumeUnitSchema,
  weeks: z.array(gymWeekVolumeSchema),
});

export const gymOverviewResponseSchema = z.strictObject({
  date: calendarDateSchema,
  week: gymWeekSchema,
  recentWorkouts: z.array(gymWorkoutSchema),
  exercises: z.array(gymExerciseProgressSchema),
});

export type GymMeasure = z.infer<typeof gymMeasureSchema>;
export type GymLoad = z.infer<typeof gymLoadSchema>;
export type GymFigure = z.infer<typeof gymFigureSchema>;
export type GymBuiltInExercise = z.infer<typeof gymBuiltInExerciseSchema>;
export type GymVolumeUnit = z.infer<typeof gymVolumeUnitSchema>;
export type GymExerciseInput = z.infer<typeof gymExerciseInputSchema>;
export type GymExercise = z.infer<typeof gymExerciseSchema>;
export type GymExercisesResponse = z.infer<typeof gymExercisesResponseSchema>;
export type GymSetAmounts = z.infer<typeof gymSetAmountsSchema>;
export type GymRoutineExerciseInput = z.input<
  typeof gymRoutineExerciseInputSchema
>;
export type GymRoutineInput = z.input<typeof gymRoutineInputSchema>;
export type GymRoutineFields = z.output<typeof gymRoutineInputSchema>;
export type GymRoutineExercise = z.infer<typeof gymRoutineExerciseSchema>;
export type GymRoutine = z.infer<typeof gymRoutineSchema>;
export type GymRoutinesResponse = z.infer<typeof gymRoutinesResponseSchema>;
export type GymRoutineOrderInput = z.infer<typeof gymRoutineOrderInputSchema>;
export type GymSessionExercise = z.infer<typeof gymSessionExerciseSchema>;
export type GymRoutineSession = z.infer<typeof gymRoutineSessionSchema>;
export type GymSetInput = z.input<typeof gymSetInputSchema>;
export type GymWorkoutInput = z.input<typeof gymWorkoutInputSchema>;
export type GymWorkoutFields = z.output<typeof gymWorkoutInputSchema>;
export type GymSet = z.infer<typeof gymSetSchema>;
export type GymWorkoutTotals = z.infer<typeof gymWorkoutTotalsSchema>;
export type GymWorkout = z.infer<typeof gymWorkoutSchema>;
export type GymDayPath = z.infer<typeof gymDayPathSchema>;
export type GymDaySummary = z.infer<typeof gymDaySummarySchema>;
export type GymDayResponse = z.infer<typeof gymDayResponseSchema>;
export type GymOverviewQuery = z.infer<typeof gymOverviewQuerySchema>;
export type GymWeek = z.infer<typeof gymWeekSchema>;
export type GymBestSet = z.infer<typeof gymBestSetSchema>;
export type GymWeekVolume = z.infer<typeof gymWeekVolumeSchema>;
export type GymExerciseProgress = z.infer<typeof gymExerciseProgressSchema>;
export type GymOverviewResponse = z.infer<typeof gymOverviewResponseSchema>;
