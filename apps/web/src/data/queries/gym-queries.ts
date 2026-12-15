import type {
  CalendarDateText,
  GymDayResponse,
  GymExercise,
  GymExerciseInput,
  GymExercisesResponse,
  GymOverviewResponse,
  GymRoutine,
  GymRoutineInput,
  GymRoutineSession,
  GymRoutinesResponse,
  GymWorkout,
  GymWorkoutInput,
} from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  deleteGymExercise,
  deleteGymRoutine,
  deleteGymWorkout,
  fetchGymDay,
  fetchGymExercises,
  fetchGymOverview,
  fetchGymRoutineSession,
  fetchGymRoutines,
  postGymExercise,
  postGymRoutine,
  postGymWorkout,
  putGymExercise,
  putGymRoutine,
  putGymRoutineOrder,
  putGymWorkout,
} from "../endpoints/gym-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useGymExercises(): ServerState<GymExercisesResponse> {
  return useQuery({
    queryKey: queryKeys.gymExercises,
    queryFn: fetchGymExercises,
  });
}

export function useGymRoutines(): ServerState<GymRoutinesResponse> {
  return useQuery({
    queryKey: queryKeys.gymRoutines,
    queryFn: fetchGymRoutines,
  });
}

export function useGymRoutineSession(
  routineId: number | undefined,
): ServerState<GymRoutineSession> {
  return useQuery({
    queryKey: queryKeys.gymRoutineSession(routineId ?? 0),
    queryFn:
      routineId === undefined
        ? skipToken
        : () => fetchGymRoutineSession(routineId),
    staleTime: 0,
    gcTime: 0,
  });
}

export function useGymDay(
  date: CalendarDateText | undefined,
): ServerState<GymDayResponse> {
  return useQuery({
    queryKey: queryKeys.gymDay(date ?? ""),
    queryFn: date === undefined ? skipToken : () => fetchGymDay(date),
    placeholderData: (previous) => previous,
  });
}

export function useGymOverview(): ServerState<GymOverviewResponse> {
  return useQuery({
    queryKey: queryKeys.gymOverview,
    queryFn: fetchGymOverview,
  });
}

export interface GymActions {
  readonly addExercise: (input: GymExerciseInput) => Promise<GymExercise>;
  readonly updateExercise: (
    id: number,
    input: GymExerciseInput,
  ) => Promise<GymExercise>;
  readonly removeExercise: (id: number) => Promise<void>;
  readonly addRoutine: (input: GymRoutineInput) => Promise<GymRoutine>;
  readonly updateRoutine: (
    id: number,
    input: GymRoutineInput,
  ) => Promise<GymRoutine>;
  readonly removeRoutine: (id: number) => Promise<void>;
  readonly orderRoutines: (
    routineIds: readonly number[],
  ) => Promise<GymRoutinesResponse>;
  readonly loadRoutineSession: (
    routineId: number,
  ) => Promise<GymRoutineSession>;
  readonly addWorkout: (input: GymWorkoutInput) => Promise<GymWorkout>;
  readonly updateWorkout: (
    id: number,
    input: GymWorkoutInput,
  ) => Promise<GymWorkout>;
  readonly removeWorkout: (id: number) => Promise<void>;
}

async function reloadGym(client: QueryClient): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.allGym }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
    client.invalidateQueries({ queryKey: queryKeys.allStatistics }),
    client.invalidateQueries({ queryKey: queryKeys.allOccurrences }),
    client.invalidateQueries({ queryKey: queryKeys.allInsights }),
    client.invalidateQueries({ queryKey: queryKeys.allPlans }),
  ]);
}

async function afterChange<Saved>(
  client: QueryClient,
  change: Promise<Saved>,
): Promise<Saved> {
  const saved = await change;
  await reloadGym(client);
  return saved;
}

export function gymActions(client: QueryClient): GymActions {
  return {
    addExercise: (input) => afterChange(client, postGymExercise(input)),
    updateExercise: (id, input) =>
      afterChange(client, putGymExercise(id, input)),
    removeExercise: (id) => afterChange(client, deleteGymExercise(id)),
    addRoutine: (input) => afterChange(client, postGymRoutine(input)),
    updateRoutine: (id, input) => afterChange(client, putGymRoutine(id, input)),
    removeRoutine: (id) => afterChange(client, deleteGymRoutine(id)),
    orderRoutines: (routineIds) =>
      afterChange(client, putGymRoutineOrder(routineIds)),
    loadRoutineSession: (routineId) => fetchGymRoutineSession(routineId),
    addWorkout: (input) => afterChange(client, postGymWorkout(input)),
    updateWorkout: (id, input) => afterChange(client, putGymWorkout(id, input)),
    removeWorkout: (id) => afterChange(client, deleteGymWorkout(id)),
  };
}

export function useGymActions(): GymActions {
  const client = useQueryClient();
  return useMemo(() => gymActions(client), [client]);
}
