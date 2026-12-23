import { useLayoutEffect, useRef, useState, type RefObject } from "react";

export interface TabParts {
  readonly tab: RefObject<HTMLAnchorElement | null>;
  readonly reading: RefObject<HTMLSpanElement | null>;
  readonly value: RefObject<HTMLSpanElement | null>;
  readonly unit: RefObject<HTMLSpanElement | null>;
  readonly chart: RefObject<HTMLSpanElement | null>;
}

export interface TabWidths {
  readonly chart: number;
  readonly unit: number;
  readonly space: number;
}

export function wordsGiveWay(
  { chart, unit, space }: TabWidths,
  quiet: boolean,
  chartLeast: number,
): boolean {
  if (unit <= 0) {
    return false;
  }
  return quiet ? chart - unit - space < chartLeast : chart < chartLeast;
}

function widthOf(element: HTMLElement | null): number {
  return element === null ? 0 : element.getBoundingClientRect().width;
}

export function useWordsGiveWay(
  chartLeast: number,
  watched: string,
): [TabParts, boolean] {
  const parts: TabParts = {
    tab: useRef<HTMLAnchorElement>(null),
    reading: useRef<HTMLSpanElement>(null),
    value: useRef<HTMLSpanElement>(null),
    unit: useRef<HTMLSpanElement>(null),
    chart: useRef<HTMLSpanElement>(null),
  };
  const space = useRef(0);
  const [quiet, setQuiet] = useState(false);
  const { tab, reading, value, unit, chart } = parts;

  useLayoutEffect(() => {
    const element = tab.current;
    if (element === null) {
      return undefined;
    }
    const measure = (): void => {
      if (widthOf(element) <= 0) {
        return;
      }
      const unitWidth = quiet
        ? (unit.current?.scrollWidth ?? 0)
        : widthOf(unit.current);
      if (!quiet) {
        space.current = Math.max(
          0,
          widthOf(reading.current) - widthOf(value.current) - unitWidth,
        );
      }
      const next = wordsGiveWay(
        {
          chart: widthOf(chart.current),
          unit: unitWidth,
          space: space.current,
        },
        quiet,
        chartLeast,
      );
      if (next !== quiet) {
        setQuiet(next);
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
  }, [chartLeast, chart, quiet, reading, tab, unit, value, watched]);

  return [parts, quiet];
}
