import { useLayoutEffect, useRef, useState, type RefObject } from "react";

export interface ElementSize {
  readonly width: number;
  readonly height: number;
}

export function useElementSize(
  fallback: ElementSize,
): [RefObject<HTMLDivElement | null>, ElementSize] {
  const element = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<ElementSize>(fallback);

  useLayoutEffect(() => {
    const target = element.current;
    if (target === null) {
      return undefined;
    }
    const measure = (): void => {
      const width = target.clientWidth;
      const height = target.clientHeight;
      setSize((before) =>
        width <= 0 || (before.width === width && before.height === height)
          ? before
          : { width, height: height > 0 ? height : before.height },
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => {
      observer.disconnect();
    };
  }, []);

  return [element, size];
}
