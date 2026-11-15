import { useEffect, useState } from "react";
import { brusselsMoment } from "../../data";
import { motionMilliseconds } from "../../style";

export const LAST_VISIT_DAY_KEY = "lifeos.today.lastVisitDay";
export const ENTRANCE_BARS = 8;

export type Entrance = "wait" | "play" | "rest";

export const ENTRANCE_MILLISECONDS =
  Math.max(
    motionMilliseconds.entrance + ENTRANCE_BARS * motionMilliseconds.stagger,
    motionMilliseconds.draw + motionMilliseconds.fast,
  ) + motionMilliseconds.fast;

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
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  useEffect(() => {
    rememberVisitDay(day);
  }, [day]);

  useEffect(() => {
    if (!firstVisit || !ready || played) {
      return undefined;
    }
    const end = setTimeout(() => {
      setPlayed(true);
    }, ENTRANCE_MILLISECONDS);
    return () => {
      clearTimeout(end);
    };
  }, [firstVisit, ready, played]);

  if (!firstVisit || played) {
    return "rest";
  }
  return ready ? "play" : "wait";
}
