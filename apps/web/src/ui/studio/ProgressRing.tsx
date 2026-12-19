import type { ReactElement } from "react";
import { ringShare } from "../RingGauge/RingGauge";
import styles from "./ProgressRing.module.css";

export interface ProgressRingProps {
  fraction: number | null;
  value: string;
  detail?: string | undefined;
  reading: string;
}

const FULL = 100;

export function ProgressRing({
  fraction,
  value,
  detail,
  reading,
}: ProgressRingProps): ReactElement {
  const share = ringShare(fraction);
  return (
    <span
      className={styles["ring"]}
      role="img"
      aria-label={reading}
      data-empty={share === 0}
    >
      <svg className={styles["drawing"]} aria-hidden="true">
        <circle className={styles["track"]} pathLength={FULL} />
        <circle
          className={styles["value"]}
          data-part="ring-value"
          pathLength={FULL}
          strokeDashoffset={FULL - share}
        />
      </svg>
      <span className={styles["text"]} aria-hidden="true">
        <span
          className={styles["figure"]}
          data-size={detail === undefined ? "large" : "regular"}
        >
          {value}
        </span>
        {detail !== undefined && (
          <span className={styles["detail"]}>{detail}</span>
        )}
      </span>
    </span>
  );
}
