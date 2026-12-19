import type { GymExercise, GymSetAmounts } from "@lifeos/contracts";
import type { SetTexts, Wording } from "../../style";
import { isGymFigureName, type GymFigureName } from "../../ui";

const ARM_FIGURES: readonly string[] = ["curl"];

export function figureOf(exercise: GymExercise): GymFigureName | null {
  return exercise.figure !== null && isGymFigureName(exercise.figure)
    ? exercise.figure
    : null;
}

export function sideNounOf(
  exercise: GymExercise,
  wording: Wording,
): string | null {
  const words = wording.messages.entry.gym;
  if (exercise.measure !== "reps_per_side") {
    return null;
  }
  return exercise.figure !== null && ARM_FIGURES.includes(exercise.figure)
    ? words.sideNouns.arm
    : words.sideNouns.side;
}

export function amountLabelOf(exercise: GymExercise, wording: Wording): string {
  const words = wording.messages.entry.gym;
  if (exercise.measure === "seconds") {
    return words.seconds;
  }
  const sideNoun = sideNounOf(exercise, wording);
  return sideNoun === null ? words.reps : words.repsPerSide(sideNoun);
}

export function amountUnitOf(exercise: GymExercise, wording: Wording): string {
  const words = wording.messages.entry.gym;
  if (exercise.measure === "seconds") {
    return "s";
  }
  const sideNoun = sideNounOf(exercise, wording);
  return sideNoun === null ? words.repsUnit : words.perSideUnit(sideNoun);
}

export function isWeighted(exercise: GymExercise): boolean {
  return exercise.load === "weighted";
}

export function setTextsOf(
  exercise: GymExercise,
  amounts: GymSetAmounts,
  wording: Wording,
): SetTexts {
  return { ...amounts, sideNoun: sideNounOf(exercise, wording) };
}

export function figureLabelOf(exercise: GymExercise, wording: Wording): string {
  const words = wording.messages.entry.gym;
  return figureOf(exercise) === null
    ? words.noDrawing(exercise.name)
    : exercise.name;
}
