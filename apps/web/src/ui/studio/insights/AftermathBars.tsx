import type { CSSProperties, ReactElement } from "react";
import { studioTabsFactors } from "../../../style";
import styles from "./AftermathBars.module.css";

export interface AftermathBarView {
  readonly key: string;
  readonly day: string;
  readonly value: number;
  readonly low: number | null;
  readonly high: number | null;
  readonly text: string;
  readonly clear: boolean;
  readonly name: string;
}

export interface AftermathBarsProps {
  label: string;
  color: string;
  bars: readonly AftermathBarView[];
  reach: number;
  order: number;
}

export interface BarPlace {
  readonly top: number;
  readonly height: number;
  readonly whiskerTop: number | null;
  readonly whiskerHeight: number;
  readonly label: number;
  readonly rises: boolean;
}

const MIDDLE = 1 / 2;

export function barPlace(
  { value, low, high }: Pick<AftermathBarView, "value" | "low" | "high">,
  reach: number,
): BarPlace {
  const half = studioTabsFactors.insightsAftermathHalf;
  const at = (amount: number): number =>
    reach === 0 ? MIDDLE : MIDDLE - (amount / reach) * half;
  const rises = value >= 0;
  const top = Math.min(at(0), at(value));
  const height = Math.abs(at(value) - at(0));
  const whiskerTop = high === null ? null : at(high);
  const whiskerBottom = low === null ? null : at(low);
  return {
    top,
    height,
    whiskerTop,
    whiskerHeight:
      whiskerTop === null || whiskerBottom === null
        ? 0
        : whiskerBottom - whiskerTop,
    label: rises
      ? Math.min(top, whiskerTop ?? top)
      : Math.max(top + height, whiskerBottom ?? top + height),
    rises,
  };
}

export function AftermathBars({
  label,
  color,
  bars,
  reach,
  order,
}: AftermathBarsProps): ReactElement {
  return (
    <ol
      className={styles["bars"]}
      aria-label={label}
      style={{ "--tone": color, "--column": String(order) } as CSSProperties}
    >
      {bars.map((bar, step) => {
        const place = barPlace(bar, reach);
        return (
          <li
            key={bar.key}
            className={styles["slot"]}
            data-clear={bar.clear}
            data-rises={place.rises}
            aria-label={bar.name}
            style={
              {
                "--top": String(place.top),
                "--height": String(place.height),
                "--whisker-top": String(place.whiskerTop ?? 0),
                "--whisker-height": String(place.whiskerHeight),
                "--label": String(place.label),
                "--step": String(step),
              } as CSSProperties
            }
          >
            <span className={styles["plot"]} aria-hidden="true">
              <span className={styles["zero"]} />
              <span className={styles["bar"]} data-part="aftermath-bar" />
              {place.whiskerTop !== null && (
                <span className={styles["whisker"]} />
              )}
              <span className={styles["value"]}>{bar.text}</span>
            </span>
            <span className={styles["day"]} aria-hidden="true">
              {bar.day}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
