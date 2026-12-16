import {
  useEffect,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from "react";
import { pointedIndex } from "./use-active-point";

export interface DayCursor {
  readonly current: () => number | null;
  readonly point: (index: number | null) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

export function createDayCursor(): DayCursor {
  const listeners = new Set<() => void>();
  let pointed: number | null = null;
  return {
    current: () => pointed,
    point: (index) => {
      if (index === pointed) {
        return;
      }
      pointed = index;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useDayCursor(): DayCursor {
  const [cursor] = useState(createDayCursor);
  useEffect(() => {
    const release = (): void => {
      cursor.point(null);
    };
    window.addEventListener("pointerdown", release, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", release, { capture: true });
    };
  }, [cursor]);
  return cursor;
}

const TOUCH = "touch";

export interface DayPointing {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
}

export function dayPointing(
  cursor: DayCursor,
  positions: readonly number[],
): DayPointing {
  const follow = (event: PointerEvent<HTMLElement>): void => {
    if (positions.length > 0) {
      cursor.point(pointedIndex(positions, event));
    }
  };
  return {
    onPointerDown: follow,
    onPointerMove: follow,
    onPointerLeave: ({ pointerType }) => {
      if (pointerType !== TOUCH) {
        cursor.point(null);
      }
    },
  };
}

export function usePointedDay(
  cursor: DayCursor,
  dayCount: number,
): number | null {
  const pointed = useSyncExternalStore(cursor.subscribe, cursor.current);
  return pointed === null || dayCount === 0
    ? null
    : Math.min(pointed, dayCount - 1);
}
