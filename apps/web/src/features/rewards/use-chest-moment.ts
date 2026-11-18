import { useEffect, useState } from "react";
import { chestMilliseconds } from "../../style";
import {
  type ChestMoment,
  FINISHED_AT,
  SETTLED_MOMENT,
  chestMomentAt,
} from "./chest-timeline";

interface Played {
  readonly key: string;
  readonly elapsed: number;
}

export function useChestMoment(key: string, still: boolean): ChestMoment {
  const [played, setPlayed] = useState<Played>({ key, elapsed: 0 });

  useEffect(() => {
    if (still) {
      return undefined;
    }
    const startedAt = Date.now();
    setPlayed({ key, elapsed: 0 });
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setPlayed({ key, elapsed });
      if (elapsed >= FINISHED_AT) {
        clearInterval(timer);
      }
    }, chestMilliseconds.tick);
    return () => {
      clearInterval(timer);
    };
  }, [key, still]);

  if (still) {
    return SETTLED_MOMENT;
  }
  return chestMomentAt(played.key === key ? played.elapsed : 0);
}
