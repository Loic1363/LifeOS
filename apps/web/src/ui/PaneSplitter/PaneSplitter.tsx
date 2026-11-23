import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from "react";
import styles from "./PaneSplitter.module.css";

export type SplitterSide = "start" | "end";

export interface PaneSplitterProps {
  label: string;
  value: number;
  min: number;
  max: number;
  side: SplitterSide;
  step?: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}

export const SPLITTER_STEP_PX = 16;

export function sizeWithin(value: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, value)));
}

export function sizeAfterKey(
  key: string,
  size: { value: number; min: number; max: number; step: number },
  side: SplitterSide,
): number | null {
  const grows = side === "start" ? "ArrowRight" : "ArrowLeft";
  const shrinks = side === "start" ? "ArrowLeft" : "ArrowRight";
  if (key === grows) {
    return sizeWithin(size.value + size.step, size.min, size.max);
  }
  if (key === shrinks) {
    return sizeWithin(size.value - size.step, size.min, size.max);
  }
  if (key === "Home") {
    return size.min;
  }
  return key === "End" ? size.max : null;
}

interface Drag {
  readonly startX: number;
  readonly startValue: number;
  latest: number;
}

export function PaneSplitter({
  label,
  value,
  min,
  max,
  side,
  step = SPLITTER_STEP_PX,
  onChange,
  onCommit,
}: PaneSplitterProps): ReactElement {
  const stopDrag = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      stopDrag.current?.();
    },
    [],
  );

  const startDrag = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || stopDrag.current !== null) {
      return;
    }
    event.preventDefault();
    const drag: Drag = {
      startX: event.clientX,
      startValue: value,
      latest: value,
    };
    const follow = (moved: globalThis.PointerEvent): void => {
      const travelled = moved.clientX - drag.startX;
      const wanted = sizeWithin(
        drag.startValue + (side === "start" ? travelled : -travelled),
        min,
        max,
      );
      if (wanted !== drag.latest) {
        drag.latest = wanted;
        onChange(wanted);
      }
    };
    const stop = (): void => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      stopDrag.current = null;
    };
    const release = (): void => {
      stop();
      onCommit?.(drag.latest);
    };
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    stopDrag.current = stop;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const wanted = sizeAfterKey(event.key, { value, min, max, step }, side);
    if (wanted === null) {
      return;
    }
    event.preventDefault();
    onChange(wanted);
    onCommit?.(wanted);
  };

  return (
    <div
      className={styles["splitter"]}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onPointerDown={startDrag}
      onKeyDown={onKeyDown}
    />
  );
}
