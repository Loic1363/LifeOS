import { useMemo, type ReactElement } from "react";
import { DayMatrix, useWording } from "../../../ui";
import { dayMatrixOf, type MatrixView } from "./day-matrices";
import type { StudioDrinksData } from "./studio-drinks-data";

export interface DrinksMatrixProps {
  data: StudioDrinksData;
  view: MatrixView;
}

export function DrinksMatrix({ data, view }: DrinksMatrixProps): ReactElement {
  const wording = useWording();
  const { common, studioWindow } = wording.messages;
  const { history, stretch } = data;
  const figures = useMemo(
    () => dayMatrixOf(view, history ?? [], stretch, wording),
    [view, history, stretch, wording],
  );
  return (
    <DayMatrix
      {...figures}
      emptyMessage={
        history === undefined ? common.loading : studioWindow.notEnoughDays
      }
    />
  );
}
