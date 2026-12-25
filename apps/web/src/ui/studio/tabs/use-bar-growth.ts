import { useLayoutEffect, type RefObject } from "react";
import {
  cubicBezierCss,
  studioTabsEasings,
  studioTabsMotionMs,
} from "../../../style";
import { useMediaQuery } from "../../AppShell/use-media-query";
import { useThemeMediaQueries } from "../../theme/ThemeProvider";

export type GrowthSide = "bottom" | "left";

export interface BarGrowth {
  readonly side: GrowthSide;
  readonly step: number;
  readonly corner: number;
  readonly replayKey: string;
}

export const GROWN_ATTRIBUTE = "data-grow";

const HIDDEN_INSET: Readonly<Record<GrowthSide, string>> = {
  bottom: "100% 0 0 0",
  left: "0 100% 0 0",
};

export function growthFrames(side: GrowthSide, corner: number): Keyframe[] {
  const round = `round ${String(corner)}px`;
  return [
    { clipPath: `inset(${HIDDEN_INSET[side]} ${round})` },
    { clipPath: `inset(0 ${round})` },
  ];
}

export function growthTiming(
  order: number,
  step: number,
): KeyframeAnimationOptions {
  return {
    duration: studioTabsMotionMs.barGrow,
    delay: order * step,
    easing: cubicBezierCss(studioTabsEasings.barGrow),
    fill: "backwards",
  };
}

export function useBarGrowth(
  root: RefObject<HTMLElement | null>,
  { side, step, corner, replayKey }: BarGrowth,
): void {
  const still = useMediaQuery(useThemeMediaQueries().reducedMotion);
  useLayoutEffect(() => {
    const field = root.current;
    if (still || field === null) {
      return undefined;
    }
    const animations = [
      ...field.querySelectorAll<HTMLElement>(`[${GROWN_ATTRIBUTE}]`),
    ].flatMap((element) =>
      typeof element.animate === "function"
        ? [
            element.animate(
              growthFrames(side, corner),
              growthTiming(Number(element.getAttribute(GROWN_ATTRIBUTE)), step),
            ),
          ]
        : [],
    );
    return () => {
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [root, side, step, corner, replayKey, still]);
}
