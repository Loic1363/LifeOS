import { useLayoutEffect, useRef, type RefObject } from "react";
import { useTheme } from "../theme/ThemeProvider";

export interface HorizontalExtent {
  readonly left: number;
  readonly right: number;
}

export const VIEWPORT_SHIFT_PROPERTY = "--viewport-shift";

export function shiftInsideViewport(
  panel: HorizontalExtent,
  viewportWidth: number,
  margin: number,
): number {
  const pastRightEdge = panel.right - (viewportWidth - margin);
  const towardsLeft = pastRightEdge > 0 ? -pastRightEdge : 0;
  const pastLeftEdge = margin - (panel.left + towardsLeft);
  return pastLeftEdge > 0 ? towardsLeft + pastLeftEdge : towardsLeft;
}

export function useInsideViewport<Panel extends HTMLElement>(
  shown: boolean,
): RefObject<Panel | null> {
  const panel = useRef<Panel>(null);
  const margin = useTheme().scale.gutterPx.narrow;

  useLayoutEffect(() => {
    const element = panel.current;
    if (!shown || element === null) {
      return;
    }
    element.style.removeProperty(VIEWPORT_SHIFT_PROPERTY);
    const box = element.getBoundingClientRect();
    if (box.width === 0) {
      return;
    }
    const shift = shiftInsideViewport(
      box,
      document.documentElement.clientWidth,
      margin,
    );
    if (shift !== 0) {
      element.style.setProperty(VIEWPORT_SHIFT_PROPERTY, `${String(shift)}px`);
    }
  }, [shown, margin]);

  return panel;
}
