import {
  type RoutineDetails,
  type RoutineDraft,
  createRoutineDetails,
  reorderedRoutineIds,
} from "../../domain/gym/routine.js";
import { routineSession } from "../../domain/gym/routine-session.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { GymRepository } from "./gym-repository.js";
import {
  type ExerciseCatalog,
  type RoutineListView,
  type RoutineSessionView,
  type RoutineView,
  loadCatalog,
} from "./gym-views.js";

function requireDetails(
  draft: RoutineDraft,
  catalog: ExerciseCatalog,
): RoutineDetails {
  const details = createRoutineDetails(draft, catalog);
  if (!details.ok) {
    throw new InvalidInputError(details.issues);
  }
  return details.value;
}

export class ManageRoutines {
  constructor(private readonly gym: GymRepository) {}

  async list(): Promise<RoutineListView> {
    const routines = await this.gym.listRoutines();
    return { routines, catalog: await loadCatalog(this.gym) };
  }

  async add(draft: RoutineDraft): Promise<RoutineView> {
    const details = requireDetails(draft, await loadCatalog(this.gym));
    const routine = await this.gym.addRoutine(details);
    return { routine, catalog: await loadCatalog(this.gym) };
  }

  async update(id: number, draft: RoutineDraft): Promise<RoutineView | null> {
    const details = requireDetails(draft, await loadCatalog(this.gym));
    const routine = await this.gym.updateRoutine(id, details);
    return routine === null
      ? null
      : { routine, catalog: await loadCatalog(this.gym) };
  }

  remove(id: number): Promise<boolean> {
    return this.gym.removeRoutine(id);
  }

  async order(routineIds: readonly number[]): Promise<RoutineListView> {
    const current = await this.gym.listRoutines();
    const ordered = reorderedRoutineIds(
      current.map((routine) => routine.id),
      routineIds,
    );
    if (!ordered.ok) {
      throw new InvalidInputError(ordered.issues);
    }
    await this.gym.orderRoutines(ordered.value);
    return this.list();
  }

  async session(id: number): Promise<RoutineSessionView | null> {
    const routine = await this.gym.findRoutine(id);
    if (routine === null) {
      return null;
    }
    const lastWorkout = await this.gym.findLastWorkoutOfRoutine(id);
    return {
      routine,
      exercises: routineSession(routine, lastWorkout),
      catalog: await loadCatalog(this.gym),
    };
  }
}
