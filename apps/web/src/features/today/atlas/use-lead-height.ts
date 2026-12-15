import { useLayoutEffect, useRef, type RefObject } from "react";

export const TOP_HEIGHT_PROPERTY = "--atlas-top-height";
export const TARGETS_HEIGHT_PROPERTY = "--atlas-targets-height";

export interface LeadHeight {
  readonly rail: RefObject<HTMLDivElement | null>;
  readonly top: RefObject<HTMLDivElement | null>;
  readonly targets: RefObject<HTMLDivElement | null>;
}

export function useLeadHeight(): LeadHeight {
  const rail = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const targets = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const aligned = rail.current;
    const parts = [
      { element: top.current, property: TOP_HEIGHT_PROPERTY },
      { element: targets.current, property: TARGETS_HEIGHT_PROPERTY },
    ];
    const measure = (): void => {
      for (const { element, property } of parts) {
        const height = element?.getBoundingClientRect().height ?? 0;
        aligned?.style.setProperty(property, `${String(height)}px`);
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    for (const { element } of parts) {
      if (element !== null) {
        observer.observe(element);
      }
    }
    return () => {
      observer.disconnect();
    };
  }, []);

  return { rail, top, targets };
}
