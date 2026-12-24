import { useCallback, useRef, type RefObject } from "react";
import { useMediaQuery } from "../AppShell/use-media-query";
import { useThemeMediaQueries } from "../theme/ThemeProvider";

const SCROLLING = new Set(["auto", "scroll"]);

export function scrollerOf(element: HTMLElement): Element {
  for (
    let parent = element.parentElement;
    parent !== null;
    parent = parent.parentElement
  ) {
    if (
      SCROLLING.has(getComputedStyle(parent).overflowY) &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
  }
  return document.scrollingElement ?? document.documentElement;
}

export function riseBeyondView(
  elementTop: number,
  rise: number,
  viewTop: number,
  margin: number,
): number {
  return Math.max(0, viewTop + margin - (elementTop - rise));
}

export interface KeptInView<Target extends HTMLElement> {
  readonly ref: RefObject<Target | null>;
  readonly keepThroughRise: (rise: number) => void;
}

export function useKeptInView<
  Target extends HTMLElement,
>(): KeptInView<Target> {
  const ref = useRef<Target>(null);
  const still = useMediaQuery(useThemeMediaQueries().reducedMotion);
  const keepThroughRise = useCallback(
    (rise: number) => {
      const element = ref.current;
      if (element === null) {
        return;
      }
      const scroller = scrollerOf(element);
      const viewTop =
        scroller === document.scrollingElement
          ? 0
          : Math.max(0, scroller.getBoundingClientRect().top);
      const margin =
        Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
      const beyond = riseBeyondView(
        element.getBoundingClientRect().top,
        rise,
        viewTop,
        margin,
      );
      if (beyond > 0) {
        scroller.scrollBy({
          top: -beyond,
          behavior: still ? "instant" : "smooth",
        });
      }
    },
    [still],
  );
  return { ref, keepThroughRise };
}
