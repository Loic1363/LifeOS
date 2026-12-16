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

export function pointedIndex(
  positions: readonly number[],
  { currentTarget, clientX }: PointerEvent<HTMLElement>,
): number {
  return nearestIndex(
    positions,
    clientX - currentTarget.getBoundingClientRect().left,
  );
}

const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

export interface PointChoice {
  readonly positions: readonly number[];
  readonly index: number | null;
  readonly choose: (index: number | null) => void;
}

export function pointReader({
  positions,
  index,
  choose,
}: PointChoice): PointReader {
  const last = positions.length - 1;

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const step = KEY_STEPS[event.key];
    if (step !== undefined) {
      event.preventDefault();
      choose(Math.min(last, Math.max(0, (index ?? last) + step)));
    } else if (event.key === "Home") {
      event.preventDefault();
      choose(0);
    } else if (event.key === "End") {
      event.preventDefault();
      choose(last);
    }
  };

  return {
    role: "slider",
    tabIndex: 0,
    "aria-orientation": "horizontal",
    "aria-valuemin": 1,
    "aria-valuemax": positions.length,
    "aria-valuenow": (index ?? last) + 1,
    onPointerMove: (event) => {
      choose(pointedIndex(positions, event));
    },
    onPointerLeave: () => {
      choose(null);
    },
    onFocus: () => {
      choose(index ?? last);
    },
    onBlur: () => {
      choose(null);
    },
    onKeyDown,
  };
}

export function useActivePoint(positions: readonly number[]): ActivePoint {
  const [chosen, setChosen] = useState<number | null>(null);
  const index = chosen === null ? null : Math.min(chosen, positions.length - 1);
  return {
    index,
    reader: pointReader({ positions, index, choose: setChosen }),
  };
}
