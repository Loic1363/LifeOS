import { useRef, type CSSProperties, type ReactElement } from "react";
import type { DayBar } from "../../charts/DayBars";
import {
  MOTION_ATTRIBUTE,
  ORDER_ATTRIBUTE,
  OWN_MOTION_ATTRIBUTE,
  useTodayEntrance,
} from "./today-motion";
import styles from "./today-parts.module.css";

const PERCENT = 100;

export function barShareOf(value: number, highest: number): number {
  return highest <= 0 ? 0 : Math.min(1, Math.max(0, value / highest));
}

export function StudioWeekBars({
  label,
  bars,
  plays,
}: {
  readonly label: string;
  readonly bars: readonly DayBar[];
  readonly plays: boolean;
}): ReactElement {
  const field = useRef<HTMLUListElement>(null);
  useTodayEntrance(field, plays, true);
  const highest = Math.max(0, ...bars.map((bar) => bar.value));
  return (
    <ul
      ref={field}
      className={styles["weekBars"]}
      aria-label={label}
      {...{ [OWN_MOTION_ATTRIBUTE]: "" }}
    >
      {bars.map((bar, index) => (
        <li
          key={bar.key}
          className={styles["weekDay"]}
          data-highlighted={bar.highlighted}
          aria-label={bar.text}
          title={bar.text}
        >
          <span className={styles["weekPlot"]}>
            <span
              className={styles["weekBar"]}
              data-part="week-bar"
              style={
                {
                  "--bar-share": `${String(barShareOf(bar.value, highest) * PERCENT)}%`,
                } as CSSProperties
              }
              {...{ [MOTION_ATTRIBUTE]: "growUp", [ORDER_ATTRIBUTE]: index }}
            />
          </span>
          <span className={styles["weekLabel"]} aria-hidden="true">
            {bar.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
