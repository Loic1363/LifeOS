import { useState, type PointerEvent } from "react";
import {
  pointedIndex,
  pointReader,
  type ActivePoint,
  type PointReader,
} from "../../charts/use-active-point";
import type { RowReader } from "../use-active-row";

export interface TouchablePointReader extends Omit<
  PointReader,
  "onPointerLeave"
> {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
}

export interface TouchableRowReader extends Omit<RowReader, "onPointerLeave"> {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
}

export function useTouchablePoint(positions: readonly number[]): Omit<
  ActivePoint,
  "reader"
> & {
  readonly reader: TouchablePointReader;
} {
  const [chosen, setChosen] = useState<number | null>(null);
  const index =
    chosen === null
      ? null
      : Math.min(chosen, Math.max(0, positions.length - 1));
  const reader = pointReader({ positions, index, choose: setChosen });
  return {
    index,
    reader: {
      ...reader,
      onPointerDown: (event) => {
        setChosen(pointedIndex(positions, event));
      },
      onPointerLeave: ({ pointerType }) => {
        if (pointerType !== "touch") {
          reader.onPointerLeave();
        }
      },
    },
  };
}

export function touchableRows(reader: RowReader): TouchableRowReader {
  return {
    ...reader,
    onPointerDown: reader.onPointerMove,
    onPointerLeave: ({ pointerType }) => {
      if (pointerType !== "touch") {
        reader.onPointerLeave();
      }
    },
  };
}
