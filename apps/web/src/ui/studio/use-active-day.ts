import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { DAYS_OF_A_WEEK, dayAt, type MatrixLayout } from "./matrix-layout";

export interface DayReader {
  readonly role: "slider";
  readonly tabIndex: 0;
  readonly "aria-orientation": "horizontal";
  readonly "aria-valuemin": number;
  readonly "aria-valuemax": number;
  readonly "aria-valuenow": number;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -DAYS_OF_A_WEEK,
  ArrowRight: DAYS_OF_A_WEEK,
};

export function useActiveDay(
  days: number,
  { firstRow, pitch }: Pick<MatrixLayout, "firstRow" | "pitch">,
): { readonly index: number | null; readonly reader: DayReader } {
  const [chosen, setChosen] = useState<number | null>(null);
  const last = Math.max(0, days - 1);
  const index = chosen === null ? null : Math.min(chosen, last);
  const point = ({
    currentTarget,
    clientX,
    clientY,
  }: PointerEvent<HTMLElement>): void => {
    const { left, top } = currentTarget.getBoundingClientRect();
    setChosen(
      dayAt(
        {
          week: Math.floor((clientX - left) / pitch),
          row: Math.floor((clientY - top) / pitch),
        },
        firstRow,
        days,
      ),
    );
  };
  return {
    index,
    reader: {
      role: "slider",
      tabIndex: 0,
      "aria-orientation": "horizontal",
      "aria-valuemin": 1,
      "aria-valuemax": days,
      "aria-valuenow": (index ?? last) + 1,
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: ({ pointerType }) => {
        if (pointerType !== "touch") {
          setChosen(null);
        }
      },
      onFocus: () => {
        setChosen(index ?? last);
      },
      onBlur: () => {
        setChosen(null);
      },
      onKeyDown: (event) => {
        const step = KEY_STEPS[event.key];
        if (step !== undefined) {
          event.preventDefault();
          const current = index ?? last;
          const next = current + step;
          setChosen(next < 0 || next > last ? current : next);
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          setChosen(event.key === "Home" ? 0 : last);
        }
      },
    },
  };
}
