import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { nearestIndex } from "./chart-geometry";

export interface PointReader {
  readonly role: "slider";
  readonly tabIndex: 0;
  readonly "aria-orientation": "horizontal";
  readonly "aria-valuemin": number;
  readonly "aria-valuemax": number;
  readonly "aria-valuenow": number;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: () => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

export interface ActivePoint {
  readonly index: number | null;
  readonly reader: PointReader;
}

const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

export function useActivePoint(positions: readonly number[]): ActivePoint {
  const [chosen, setChosen] = useState<number | null>(null);
  const last = positions.length - 1;
  const index = chosen === null ? null : Math.min(chosen, last);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const step = KEY_STEPS[event.key];
    if (step !== undefined) {
      event.preventDefault();
      setChosen(Math.min(last, Math.max(0, (index ?? last) + step)));
    } else if (event.key === "Home") {
      event.preventDefault();
      setChosen(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setChosen(last);
    }
  };

  return {
    index,
    reader: {
      role: "slider",
      tabIndex: 0,
      "aria-orientation": "horizontal",
      "aria-valuemin": 1,
      "aria-valuemax": positions.length,
      "aria-valuenow": (index ?? last) + 1,
      onPointerMove: (event) => {
        const { left } = event.currentTarget.getBoundingClientRect();
        setChosen(nearestIndex(positions, event.clientX - left));
      },
      onPointerLeave: () => {
        setChosen(null);
      },
      onFocus: () => {
        setChosen((current) => current ?? last);
      },
      onBlur: () => {
        setChosen(null);
      },
      onKeyDown,
    },
  };
}
