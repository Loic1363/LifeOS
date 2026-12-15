import type { CSSProperties, ReactElement } from "react";
import styles from "./DayBars.module.css";

export interface DayBar {
  readonly key: string;
  readonly label: string;
  readonly text: string;
  readonly value: number;
  readonly highlighted: boolean;
}

export interface DayBarsProps {
  label: string;
  bars: readonly DayBar[];
}

const PERCENT = 100;

function heightOf(value: number, highest: number): string {
  return highest <= 0
    ? "0%"
    : `${String((Math.max(0, value) / highest) * PERCENT)}%`;
}

export function DayBars({ label, bars }: DayBarsProps): ReactElement {
  const highest = Math.max(0, ...bars.map((bar) => bar.value));
  return (
    <ul className={styles["bars"]} aria-label={label}>
      {bars.map((bar) => (
        <li
          key={bar.key}
          className={styles["day"]}
          data-highlighted={bar.highlighted}
          aria-label={bar.text}
          title={bar.text}
        >
          <span className={styles["plot"]}>
            <span
              className={styles["bar"]}
              data-part="bar"
              style={
                {
                  "--bar-height": heightOf(bar.value, highest),
                } as CSSProperties
              }
            />
          </span>
          <span className={styles["label"]}>{bar.label}</span>
        </li>
      ))}
    </ul>
  );
}
