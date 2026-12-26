import { useLayoutEffect, type RefObject } from "react";
import {
  cubicBezierCss,
  studioTodayEasings,
  studioTodayMotionMs,
  studioTodaySizesPx,
} from "../../../style";
import { useMediaQuery } from "../../AppShell/use-media-query";
import { useThemeMediaQueries } from "../../theme/ThemeProvider";

export type TodayMotion = "rise" | "growUp" | "growRight" | "draw" | "fill";

export const MOTION_ATTRIBUTE = "data-today-motion";
export const ORDER_ATTRIBUTE = "data-today-order";
export const LENGTH_ATTRIBUTE = "data-today-length";
export const START_ATTRIBUTE = "data-today-start";
export const SPAN_ATTRIBUTE = "data-today-span";
export const OWN_MOTION_ATTRIBUTE = "data-today-own-motion";

export interface MotionPlace {
  readonly order: number;
  readonly length: number;
  readonly start: number;
  readonly span: number;
}

const SETTLE = cubicBezierCss(studioTodayEasings.settle);

const MOTIONS: readonly TodayMotion[] = [
  "rise",
  "growUp",
  "growRight",
  "draw",
  "fill",
];

export function isTodayMotion(value: string | null): value is TodayMotion {
  return MOTIONS.some((motion) => motion === value);
}

export function framesOf(motion: TodayMotion, length: number): Keyframe[] {
  switch (motion) {
    case "rise":
      return [
        {
          opacity: 0,
          transform: `translateY(${String(studioTodaySizesPx.sectionRise)}px)`,
        },
        { opacity: 1, transform: "none" },
      ];
    case "growUp":
      return [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }];
    case "growRight":
      return [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }];
    case "draw":
      return [{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }];
    case "fill":
      return [{ strokeDashoffset: String(length) }, {}];
  }
}

export function timingOf(
  motion: TodayMotion,
  { order, start, span }: Omit<MotionPlace, "length">,
): KeyframeAnimationOptions {
  const motionMs = studioTodayMotionMs;
  const timings: Readonly<
    Record<TodayMotion, { duration: number; delay: number }>
  > = {
    rise: { duration: motionMs.section, delay: order * motionMs.sectionStep },
    growUp: {
      duration: motionMs.barGrow,
      delay: motionMs.barDelay + order * motionMs.barStep,
    },
    growRight: {
      duration: motionMs.lineGrow,
      delay: motionMs.barDelay + order * motionMs.lineStep,
    },
    draw: {
      duration: span * motionMs.routeDraw,
      delay: motionMs.routeDelay + start * motionMs.routeDraw,
    },
    fill: {
      duration: motionMs.ringFill,
      delay: motionMs.ringDelay + order * motionMs.ringStep,
    },
  };
  return {
    ...timings[motion],
    easing: motion === "draw" ? "linear" : SETTLE,
    fill: "backwards",
  };
}

export const TODAY_ENTRANCE_MILLISECONDS = Math.max(
  studioTodayMotionMs.section + 6 * studioTodayMotionMs.sectionStep,
  studioTodayMotionMs.routeDelay + studioTodayMotionMs.routeDraw,
  studioTodayMotionMs.ringDelay +
    2 * studioTodayMotionMs.ringStep +
    studioTodayMotionMs.ringFill,
  studioTodayMotionMs.countUp,
);

function numberOf(element: Element, name: string, fallback: number): number {
  const value = element.getAttribute(name);
  return value === null ? fallback : Number(value);
}

export function motionPlaceOf(element: Element): MotionPlace {
  return {
    order: numberOf(element, ORDER_ATTRIBUTE, 0),
    length: numberOf(element, LENGTH_ATTRIBUTE, 0),
    start: numberOf(element, START_ATTRIBUTE, 0),
    span: numberOf(element, SPAN_ATTRIBUTE, 1),
  };
}

export function useReducedMotion(): boolean {
  return useMediaQuery(useThemeMediaQueries().reducedMotion);
}

export function useTodayEntrance(
  root: RefObject<Element | null>,
  plays: boolean,
  own = false,
): void {
  const still = useReducedMotion();
  useLayoutEffect(() => {
    const field = root.current;
    if (!plays || still || field === null) {
      return undefined;
    }
    const animations = [
      ...field.querySelectorAll(`[${MOTION_ATTRIBUTE}]`),
    ].flatMap((element) => {
      if (!own && element.closest(`[${OWN_MOTION_ATTRIBUTE}]`) !== null) {
        return [];
      }
      const motion = element.getAttribute(MOTION_ATTRIBUTE);
      if (!isTodayMotion(motion) || typeof element.animate !== "function") {
        return [];
      }
      const place = motionPlaceOf(element);
      return [
        element.animate(
          framesOf(motion, place.length),
          timingOf(motion, place),
        ),
      ];
    });
    return () => {
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [root, plays, still, own]);
}
