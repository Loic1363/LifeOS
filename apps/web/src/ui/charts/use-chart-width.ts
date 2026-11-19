import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useChartStyle } from "./use-chart-style";

export function useChartWidth(): [RefObject<HTMLDivElement | null>, number] {
  const plot = useRef<HTMLDivElement>(null);
  const { metrics } = useChartStyle();
  const [width, setWidth] = useState<number>(metrics.fallbackWidth);

  useLayoutEffect(() => {
    const element = plot.current;
    if (element === null) {
      return undefined;
    }
    const measure = (): void => {
      if (element.clientWidth > 0) {
        setWidth(element.clientWidth);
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

  return [plot, width];
}
