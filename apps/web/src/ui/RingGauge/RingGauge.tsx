import type { CSSProperties, ReactElement } from "react";
import type { MarkerArea } from "../AreaMarker/AreaMarker";
import styles from "./RingGauge.module.css";

export interface RingGaugeProps {
  fraction: number | null;
  area: MarkerArea;
  text: string;
}

const FULL = 100;

export function ringShare(fraction: number | null): number {
  if (fraction === null || Number.isNaN(fraction)) {
    return 0;
  }
  return Math.round(Math.min(1, Math.max(0, fraction)) * FULL);
}

export function RingGauge({
  fraction,
  area,
  text,
}: RingGaugeProps): ReactElement {
  const share = ringShare(fraction);
  return (
    <span
      className={styles["ring"]}
      data-area={area}
      data-empty={share === 0}
      style={{ "--ring-share": String(share) } as CSSProperties}
    >
      <svg className={styles["drawing"]} aria-hidden="true">
        <circle className={styles["track"]} pathLength={FULL} />
        <circle className={styles["value"]} pathLength={FULL} />
      </svg>
      <span className={styles["text"]}>{text}</span>
    </span>
  );
}
