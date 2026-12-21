import { useMemo, type ReactElement } from "react";
import { DayMatrix, useWording } from "../../../../ui";
import type { StudioDrinksData } from "../studio-drinks-data";
import type { DrinksTab } from "./drinks-tabs";
import { tabMatrixOf } from "./tab-matrices";

export interface TabMatrixProps {
  data: StudioDrinksData;
  view: DrinksTab;
}

export function TabMatrix({ data, view }: TabMatrixProps): ReactElement {
  const wording = useWording();
  const { common, studioWindow } = wording.messages;
  const { history, stretch } = data;
  const figures = useMemo(
    () => tabMatrixOf(view, history ?? [], stretch, wording),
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
