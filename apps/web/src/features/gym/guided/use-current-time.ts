import { useEffect, useState } from "react";

export const CLOCK_TICK_MILLISECONDS = 250;

export function useCurrentTime(now: () => Date): number {
  const [instant, setInstant] = useState(() => now().getTime());

  useEffect(() => {
    const read = (): void => {
      setInstant(now().getTime());
    };
    const interval = setInterval(read, CLOCK_TICK_MILLISECONDS);
    document.addEventListener("visibilitychange", read);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", read);
    };
  }, [now]);

  return instant;
}
