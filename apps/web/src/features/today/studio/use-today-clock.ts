import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { TODAY_ENTRANCE_MILLISECONDS } from "../../../ui";
import type { Entrance } from "../entrance";
import { periodOf, type GreetingPeriod } from "./greeting-period";

export const PERIOD_CHECK_MILLISECONDS = 60_000;

type EntranceWindow = "before" | "open" | "over";

export function useEntranceWindow(entrance: Entrance): boolean {
  const [phase, setPhase] = useState<EntranceWindow>("before");

  useEffect(() => {
    if (entrance === "play" && phase === "before") {
      setPhase("open");
    }
  }, [entrance, phase]);

  useEffect(() => {
    if (phase !== "open") {
      return undefined;
    }
    const closing = setTimeout(() => {
      setPhase("over");
    }, TODAY_ENTRANCE_MILLISECONDS);
    return () => {
      clearTimeout(closing);
    };
  }, [phase]);

  return phase === "open" || (phase === "before" && entrance === "play");
}

export function usePeriod(now: () => Date): GreetingPeriod {
  const [period, setPeriod] = useState(() => periodOf(now()));
  useEffect(() => {
    const check = setInterval(() => {
      setPeriod(periodOf(now()));
    }, PERIOD_CHECK_MILLISECONDS);
    return () => {
      clearInterval(check);
    };
  }, [now]);
  return period;
}

export function useTopOnPage(element: RefObject<HTMLElement | null>): number {
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const measure = (): void => {
      const target = element.current;
      if (target === null) {
        return;
      }
      const measured = Math.round(
        target.getBoundingClientRect().top + window.scrollY,
      );
      setTop((before) => (before === measured ? before : measured));
    };
    measure();
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    const above = element.current?.closest("main") ?? document.body;
    observer?.observe(above);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [element]);
  return top;
}
