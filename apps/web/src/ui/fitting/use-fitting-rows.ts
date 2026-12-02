import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { contentBottom, fittingRowCount } from "./fitting-rows";

export interface FittingRows<T extends HTMLElement> {
  readonly region: RefObject<T | null>;
  readonly shown: number;
}

export function useFittingRows<T extends HTMLElement>(
  enabled: boolean,
  rowSelector: string,
  rowsSignature: string,
  rowCount: number,
): FittingRows<T> {
  const region = useRef<T>(null);
  const [shown, setShown] = useState(rowCount);

  useLayoutEffect(() => {
    const measured = region.current;
    if (!enabled || measured === null) {
      return undefined;
    }
    const rows = (): readonly Element[] => [
      ...measured.querySelectorAll(rowSelector),
    ];
    const measure = (): number =>
      fittingRowCount(
        contentBottom(measured),
        rows().map((row) => row.getBoundingClientRect().bottom),
      );
    setShown(measure());
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      flushSync(() => {
        setShown(measure());
      });
    });
    observer.observe(measured);
    for (const row of rows()) {
      observer.observe(row);
    }
    return () => {
      observer.disconnect();
    };
  }, [enabled, rowSelector, rowsSignature]);

  return { region, shown: enabled ? Math.min(shown, rowCount) : rowCount };
}
