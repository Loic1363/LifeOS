import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { chartMetricsPx } from "../../style";

export function useChartWidth(): [RefObject<HTMLDivElement | null>, number] {
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>(chartMetricsPx.fallbackWidth);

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
