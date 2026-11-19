import { useEffect, useState } from "react";
import { brusselsMoment } from "../../data";
import {
  defaultScale,
  REDUCED_MOTION_QUERY,
  type ThemeScale,
} from "../../style";
import { useTheme } from "../../ui";

export const LAST_VISIT_DAY_KEY = "lifeos.today.lastVisitDay";
export const ENTRANCE_BARS = 8;

export type Entrance = "wait" | "play" | "rest";

export function entranceMilliseconds(
  motion: ThemeScale["motionMilliseconds"],
): number {
  return (
    Math.max(
      motion.entrance + ENTRANCE_BARS * motion.stagger,
      motion.draw + motion.fast,
    ) + motion.fast
  );
}

export const ENTRANCE_MILLISECONDS = entranceMilliseconds(
  defaultScale.motionMilliseconds,
);

function readLastVisitDay(): string | null {
  try {
    return window.localStorage.getItem(LAST_VISIT_DAY_KEY);
  } catch (error) {
    console.info("The last visit day could not be read", error);
    return null;
  }
}

function rememberVisitDay(day: string): void {
  try {
    window.localStorage.setItem(LAST_VISIT_DAY_KEY, day);
  } catch (error) {
    console.info("The last visit day could not be remembered", error);
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function isFirstVisitOfDay(day: string): boolean {
  return readLastVisitDay() !== day;
}

export function useEntrance(now: () => Date, ready: boolean): Entrance {
  const [day] = useState(() => brusselsMoment(now()).date);
  const [firstVisit] = useState(
    () => isFirstVisitOfDay(day) && !prefersReducedMotion(),
  );
  const [played, setPlayed] = useState(false);
  const duration = entranceMilliseconds(useTheme().scale.motionMilliseconds);

  useEffect(() => {
    rememberVisitDay(day);
  }, [day]);

  useEffect(() => {
    if (!firstVisit || !ready || played) {
      return undefined;
    }
    const end = setTimeout(() => {
      setPlayed(true);
    }, duration);
    return () => {
      clearTimeout(end);
    };
  }, [firstVisit, ready, played, duration]);

  if (!firstVisit || played) {
    return "rest";
  }
  return ready ? "play" : "wait";
}
