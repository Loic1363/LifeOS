import type { StatisticsSeriesKey } from "@lifeos/contracts";
import { useEffect, useState } from "react";

interface Brought {
  readonly key: StatisticsSeriesKey;
  readonly untilNextTap: boolean;
}

export interface BroughtSeries {
  readonly brought: StatisticsSeriesKey | null;
  readonly bring: (key: StatisticsSeriesKey) => void;
  readonly bringUntilNextTap: (key: StatisticsSeriesKey) => void;
  readonly release: () => void;
}

export function useBroughtSeries(): BroughtSeries {
  const [state, setState] = useState<Brought | null>(null);
  const waitsForTap = state?.untilNextTap === true;

  useEffect(() => {
    if (!waitsForTap) {
      return undefined;
    }
    const release = (): void => {
      setState(null);
    };
    window.addEventListener("pointerdown", release);
    return () => {
      window.removeEventListener("pointerdown", release);
    };
  }, [waitsForTap]);

  return {
    brought: state?.key ?? null,
    bring: (key) => {
      setState({ key, untilNextTap: false });
    },
    bringUntilNextTap: (key) => {
      setState({ key, untilNextTap: true });
    },
    release: () => {
      setState(null);
    },
  };
}
