import { useEffect, useState } from "react";

export const TICK_MILLISECONDS = 1000;

export function useTickingClock(now: () => Date): Date {
  const [instant, setInstant] = useState(now);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const tick = (): void => {
      setInstant(now());
    };
    const untilNextSecond =
      TICK_MILLISECONDS - (now().getTime() % TICK_MILLISECONDS);
    const alignment = setTimeout(() => {
      tick();
      interval = setInterval(tick, TICK_MILLISECONDS);
    }, untilNextSecond);
    return () => {
      clearTimeout(alignment);
      clearInterval(interval);
    };
  }, [now]);

  return instant;
}
