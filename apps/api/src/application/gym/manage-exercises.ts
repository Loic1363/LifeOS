import {
  type ExerciseDetails,
  type ExerciseDraft,
  createExerciseDetails,
  isBuiltIn,
  keepsItsKind,
  normalizeExerciseName,
} from "../../domain/gym/exercise.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import type { GymRepository, StoredExercise } from "./gym-repository.js";

export const NAME_TAKEN_MESSAGE = "another exercise already has this name";
export const BUILT_IN_MESSAGE = "a built-in exercise cannot be changed";
export const KIND_IN_USE_MESSAGE =
  "cannot change once a routine or a workout uses the exercise";
export const EXERCISE_IN_USE_MESSAGE = "is used by a routine or a workout";

const NAME_PATH = ["name"];
const ID_PATH = ["id"];

function requireDetails(draft: ExerciseDraft): ExerciseDetails {
  const details = createExerciseDetails(draft);
  if (!details.ok) {
    throw new InvalidInputError(details.issues);
  }
  return details.value;
}

function requireFreeName(
  details: ExerciseDetails,
  exercises: readonly StoredExercise[],
  ownId: number | null,
): void {
  const name = normalizeExerciseName(details.name);
  if (
    exercises.some(
      (exercise) =>
        exercise.id !== ownId && normalizeExerciseName(exercise.name) === name,
    )
  ) {
    throw invalidInput(NAME_PATH, NAME_TAKEN_MESSAGE);
  }
}

export class ManageExercises {
  constructor(private readonly gym: GymRepository) {}

  list(): Promise<readonly StoredExercise[]> {
    return this.gym.listExercises();
  }

  async add(draft: ExerciseDraft): Promise<StoredExercise> {
    const details = requireDetails(draft);
    requireFreeName(details, await this.gym.listExercises(), null);
    return this.gym.addExercise(details);
  }

  async update(
    id: number,
    draft: ExerciseDraft,
  ): Promise<StoredExercise | null> {
    const details = requireDetails(draft);
    const exercises = await this.gym.listExercises();
    const current = exercises.find((exercise) => exercise.id === id);
    if (current === undefined) {
      return null;
    }
    if (isBuiltIn(current)) {
      throw invalidInput(ID_PATH, BUILT_IN_MESSAGE);
    }
    if (current.inUse && !keepsItsKind(current, details)) {
      throw invalidInput(
        [current.measure === details.measure ? "load" : "measure"],
        KIND_IN_USE_MESSAGE,
      );
    }
    requireFreeName(details, exercises, id);
    return this.gym.updateExercise(id, details);
  }

  async remove(id: number): Promise<boolean> {
    const current = (await this.gym.listExercises()).find(
      (exercise) => exercise.id === id,
    );
    if (current === undefined) {
      return false;
    }
    if (isBuiltIn(current)) {
      throw invalidInput(ID_PATH, BUILT_IN_MESSAGE);
    }
    if (current.inUse) {
      throw invalidInput(ID_PATH, EXERCISE_IN_USE_MESSAGE);
    }
    return this.gym.removeExercise(id);
  }
}
