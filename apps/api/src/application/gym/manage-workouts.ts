import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type WorkoutDetails,
  type WorkoutDraft,
  createWorkoutDetails,
} from "../../domain/gym/workout.js";
import type { Clock } from "../clock.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import { logDayOf } from "../learning/log-day.js";
import type { GymRepository } from "./gym-repository.js";
import { type SingleWorkoutView, loadCatalog } from "./gym-views.js";

export interface WorkoutRequest extends WorkoutDraft {
  readonly day?: string | undefined;
}

export const UNKNOWN_ROUTINE_MESSAGE = "must be a known routine";

const ROUTINE_PATH = ["routineId"];

export class ManageWorkouts {
  constructor(
    private readonly gym: GymRepository,
    private readonly clock: Clock,
  ) {}

  async add(request: WorkoutRequest): Promise<SingleWorkoutView> {
    const { details, routineName } = await this.validated(
      logDayOf(request.day, this.clock),
      request,
    );
    const workout = await this.gym.addWorkout(details);
    return { workout, routineName, catalog: await loadCatalog(this.gym) };
  }

  async update(
    id: number,
    request: WorkoutRequest,
  ): Promise<SingleWorkoutView | null> {
    const current = await this.gym.findWorkout(id);
    if (current === null) {
      return null;
    }
    const day =
      request.day === undefined
        ? current.day
        : logDayOf(request.day, this.clock);
    const { details, routineName } = await this.validated(day, request);
    const workout = await this.gym.updateWorkout(id, details);
    return workout === null
      ? null
      : { workout, routineName, catalog: await loadCatalog(this.gym) };
  }

  remove(id: number): Promise<boolean> {
    return this.gym.removeWorkout(id);
  }

  private async validated(
    day: CalendarDate,
    draft: WorkoutDraft,
  ): Promise<{ details: WorkoutDetails; routineName: string | null }> {
    const details = createWorkoutDetails(
      day,
      draft,
      await loadCatalog(this.gym),
    );
    if (!details.ok) {
      throw new InvalidInputError(details.issues);
    }
    if (draft.routineId === null) {
      return { details: details.value, routineName: null };
    }
    const routine = await this.gym.findRoutine(draft.routineId);
    if (routine === null) {
      throw invalidInput(ROUTINE_PATH, UNKNOWN_ROUTINE_MESSAGE);
    }
    return { details: details.value, routineName: routine.name };
  }
}
