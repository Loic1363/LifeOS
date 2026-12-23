import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useChartStyle } from "./use-chart-style";
import { wholeColumnsIn } from "./whole-columns";

export interface ColumnSize {
  readonly column: number;
  readonly gap: number;
}

function laidOut({ width, height }: DOMRect): boolean {
  return width > 0 || height > 0;
}

export function useWholeColumns({
  column,
  gap,
}: ColumnSize): [RefObject<HTMLSpanElement | null>, number] {
  const room = useRef<HTMLSpanElement>(null);
  const { metrics } = useChartStyle();
  const [width, setWidth] = useState<number>(metrics.fallbackWidth);

  useLayoutEffect(() => {
    const element = room.current;
    if (element === null) {
      return undefined;
    }
    const measure = (): void => {
      const box = element.getBoundingClientRect();
      if (laidOut(box)) {
        setWidth(box.width);
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  return [room, wholeColumnsIn({ width, column, gap })];
}
