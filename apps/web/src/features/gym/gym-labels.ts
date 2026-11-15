import type {
  GymExercise,
  GymLoad,
  GymMeasure,
  GymSetAmounts,
} from "@lifeos/contracts";
import type { SetTexts } from "../../style";
import { isGymFigureName, type GymFigureName } from "../../ui";

export const MEASURE_LABELS: Readonly<Record<GymMeasure, string>> = {
  reps: "Repetitions",
  reps_per_side: "Repetitions per side",
  seconds: "Seconds",
};

export const LOAD_LABELS: Readonly<Record<GymLoad, string>> = {
  bodyweight: "Bodyweight",
  weighted: "Weighted",
};

const ARM_FIGURES: readonly string[] = ["curl"];

export function figureOf(exercise: GymExercise): GymFigureName | null {
  return exercise.figure !== null && isGymFigureName(exercise.figure)
    ? exercise.figure
    : null;
}

export function sideNounOf(exercise: GymExercise): string | null {
  if (exercise.measure !== "reps_per_side") {
    return null;
  }
  return exercise.figure !== null && ARM_FIGURES.includes(exercise.figure)
    ? "arm"
    : "side";
}

export function amountLabelOf(exercise: GymExercise): string {
  if (exercise.measure === "seconds") {
    return "Seconds";
  }
  const sideNoun = sideNounOf(exercise);
  return sideNoun === null ? "Reps" : `Reps per ${sideNoun}`;
}

export function amountUnitOf(exercise: GymExercise): string {
  if (exercise.measure === "seconds") {
    return "s";
  }
  const sideNoun = sideNounOf(exercise);
  return sideNoun === null ? "reps" : `per ${sideNoun}`;
}

export function isWeighted(exercise: GymExercise): boolean {
  return exercise.load === "weighted";
}

export function setTextsOf(
  exercise: GymExercise,
  amounts: GymSetAmounts,
): SetTexts {
  return { ...amounts, sideNoun: sideNounOf(exercise) };
}

export function figureLabelOf(exercise: GymExercise): string {
  return figureOf(exercise) === null
    ? `${exercise.name}, no drawing`
    : exercise.name;
}
