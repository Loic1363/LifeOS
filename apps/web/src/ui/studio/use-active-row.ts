import {
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export interface RowReader {
  readonly role: "slider";
  readonly tabIndex: 0;
  readonly "aria-orientation": "vertical";
  readonly "aria-valuemin": number;
  readonly "aria-valuemax": number;
  readonly "aria-valuenow": number;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: () => void;
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlur: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowUp: -1,
  ArrowLeft: -1,
  ArrowDown: 1,
  ArrowRight: 1,
};

export function useActiveRow(
  count: number,
  usualHeight: number,
): {
  readonly index: number | null;
  readonly rowHeight: number;
  readonly reader: RowReader;
} {
  const [chosen, setChosen] = useState<number | null>(null);
  const [rowHeight, setRowHeight] = useState(usualHeight);
  const last = Math.max(0, count - 1);
  const within = (row: number): number => Math.min(last, Math.max(0, row));
  const index = chosen === null ? null : within(chosen);
  const measure = (rows: HTMLElement): number => {
    const height = rows.getBoundingClientRect().height / Math.max(1, count);
    const measured = height > 0 ? height : usualHeight;
    setRowHeight(measured);
    return measured;
  };
  return {
    index,
    rowHeight,
    reader: {
      role: "slider",
      tabIndex: 0,
      "aria-orientation": "vertical",
      "aria-valuemin": 1,
      "aria-valuemax": count,
      "aria-valuenow": (index ?? 0) + 1,
      onPointerMove: ({ currentTarget, clientY }) => {
        const top = currentTarget.getBoundingClientRect().top;
        setChosen(within(Math.floor((clientY - top) / measure(currentTarget))));
      },
      onPointerLeave: () => {
        setChosen(null);
      },
      onFocus: ({ currentTarget }) => {
        measure(currentTarget);
        setChosen(index ?? 0);
      },
      onBlur: () => {
        setChosen(null);
      },
      onKeyDown: (event) => {
        const step = KEY_STEPS[event.key];
        if (step !== undefined) {
          event.preventDefault();
          setChosen(within((index ?? 0) + step));
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          setChosen(event.key === "Home" ? 0 : last);
        }
      },
    },
  };
}
