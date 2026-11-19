import { useEffect, useState } from "react";
import { useTheme } from "../../ui";
import {
  type ChestMoment,
  SETTLED_MOMENT,
  chestMomentAt,
  finishedAt,
} from "./chest-timeline";

interface Played {
  readonly key: string;
  readonly elapsed: number;
}

export function useChestMoment(key: string, still: boolean): ChestMoment {
  const [played, setPlayed] = useState<Played>({ key, elapsed: 0 });
  const { chestMilliseconds } = useTheme().scale;

  useEffect(() => {
    if (still) {
      return undefined;
    }
    const startedAt = Date.now();
    setPlayed({ key, elapsed: 0 });
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setPlayed({ key, elapsed });
      if (elapsed >= finishedAt(chestMilliseconds)) {
        clearInterval(timer);
      }
    }, chestMilliseconds.tick);
    return () => {
      clearInterval(timer);
    };
  }, [key, still, chestMilliseconds]);

  if (still) {
    return SETTLED_MOMENT;
  }
  return chestMomentAt(
    played.key === key ? played.elapsed : 0,
    chestMilliseconds,
  );
}
