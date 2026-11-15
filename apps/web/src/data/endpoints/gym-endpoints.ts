import {
  gymDayResponseSchema,
  gymExerciseSchema,
  gymExercisesResponseSchema,
  gymOverviewResponseSchema,
  gymRoutineSchema,
  gymRoutineSessionSchema,
  gymRoutinesResponseSchema,
  gymWorkoutSchema,
  type CalendarDateText,
  type GymDayResponse,
  type GymExercise,
  type GymExerciseInput,
  type GymExercisesResponse,
  type GymOverviewResponse,
  type GymRoutine,
  type GymRoutineInput,
  type GymRoutineSession,
  type GymRoutinesResponse,
  type GymWorkout,
  type GymWorkoutInput,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";

const EXERCISES = "/gym/exercises";
const ROUTINES = "/gym/routines";
const WORKOUTS = "/gym/workouts";

export function fetchGymExercises(): Promise<GymExercisesResponse> {
  return requestJson(gymExercisesResponseSchema, EXERCISES);
}

export function postGymExercise(input: GymExerciseInput): Promise<GymExercise> {
  return requestJson(gymExerciseSchema, EXERCISES, jsonBody("POST", input));
}

export function putGymExercise(
  id: number,
  input: GymExerciseInput,
): Promise<GymExercise> {
  return requestJson(
    gymExerciseSchema,
    `${EXERCISES}/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteGymExercise(id: number): Promise<void> {
  return requestNothing(`${EXERCISES}/${String(id)}`, DELETE_REQUEST);
}

export function fetchGymRoutines(): Promise<GymRoutinesResponse> {
  return requestJson(gymRoutinesResponseSchema, ROUTINES);
}

export function postGymRoutine(input: GymRoutineInput): Promise<GymRoutine> {
  return requestJson(gymRoutineSchema, ROUTINES, jsonBody("POST", input));
}

export function putGymRoutine(
  id: number,
  input: GymRoutineInput,
): Promise<GymRoutine> {
  return requestJson(
    gymRoutineSchema,
    `${ROUTINES}/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteGymRoutine(id: number): Promise<void> {
  return requestNothing(`${ROUTINES}/${String(id)}`, DELETE_REQUEST);
}

export function putGymRoutineOrder(
  routineIds: readonly number[],
): Promise<GymRoutinesResponse> {
  return requestJson(
    gymRoutinesResponseSchema,
    `${ROUTINES}/order`,
    jsonBody("PUT", { routineIds }),
  );
}

export function fetchGymRoutineSession(id: number): Promise<GymRoutineSession> {
  return requestJson(
    gymRoutineSessionSchema,
    `${ROUTINES}/${String(id)}/session`,
  );
}

export function fetchGymDay(date: CalendarDateText): Promise<GymDayResponse> {
  return requestJson(gymDayResponseSchema, `/gym/days/${date}`);
}

export function fetchGymOverview(): Promise<GymOverviewResponse> {
  return requestJson(gymOverviewResponseSchema, "/gym/overview");
}

export function postGymWorkout(input: GymWorkoutInput): Promise<GymWorkout> {
  return requestJson(gymWorkoutSchema, WORKOUTS, jsonBody("POST", input));
}

export function putGymWorkout(
  id: number,
  input: GymWorkoutInput,
): Promise<GymWorkout> {
  return requestJson(
    gymWorkoutSchema,
    `${WORKOUTS}/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteGymWorkout(id: number): Promise<void> {
  return requestNothing(`${WORKOUTS}/${String(id)}`, DELETE_REQUEST);
}
