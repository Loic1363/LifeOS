import type { ReactElement } from "react";
import { CrossFade } from "../CrossFade/CrossFade";
import styles from "./StretchTimer.module.css";

export interface StretchTimerSlot {
  value: string;
  unit: string;
  steady?: boolean;
}

export type StretchTimerSize = "regular" | "compact";

export interface StretchTimerProps {
  label: string;
  slots: readonly StretchTimerSlot[];
  size?: StretchTimerSize;
}

function Digits({ value, steady = false }: StretchTimerSlot): ReactElement {
  const digits = Array.from(value);
  return (
    <span className={styles["value"]}>
      {digits.map((digit, index) => (
        <span key={digits.length - index} className={styles["digit"]}>
          {steady ? digit : <CrossFade value={digit} speed="timer" />}
        </span>
      ))}
    </span>
  );
}

export function StretchTimer({
  label,
  slots,
  size = "regular",
}: StretchTimerProps): ReactElement {
  return (
    <p
      className={styles["timer"]}
      role="timer"
      aria-label={label}
      data-figures="tabular"
      data-size={size}
    >
      {slots.map((slot) => (
        <span
          key={slot.unit}
          className={styles["slot"]}
          data-unit={slot.unit}
          aria-hidden="true"
        >
          <Digits {...slot} />
          <span className={styles["unit"]}>{slot.unit}</span>
        </span>
      ))}
    </p>
  );
}
