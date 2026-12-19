import type { GymExercise } from "@lifeos/contracts";
import type { ReactElement } from "react";
import {
  GymFigure,
  type GymFigureMotion,
  type GymFigureSize,
  useWording,
} from "../../ui";
import { figureLabelOf, figureOf } from "./gym-labels";

export interface ExerciseFigureProps {
  exercise: GymExercise;
  size?: GymFigureSize;
  motion?: GymFigureMotion;
}

export function ExerciseFigure({
  exercise,
  size = "sm",
  motion = "hover",
}: ExerciseFigureProps): ReactElement {
  const wording = useWording();
  return (
    <GymFigure
      figure={figureOf(exercise)}
      label={figureLabelOf(exercise, wording)}
      size={size}
      motion={motion}
    />
  );
}
