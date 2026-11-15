import { useEffect, useState } from "react";

export const NOW_REFRESH_MILLISECONDS = 30_000;

export function useNow(refreshMilliseconds = NOW_REFRESH_MILLISECONDS): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, refreshMilliseconds);
    return () => {
      window.clearInterval(timer);
    };
  }, [refreshMilliseconds]);
  return now;
}
