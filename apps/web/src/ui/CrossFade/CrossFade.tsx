import { useState, type ReactElement } from "react";
import styles from "./CrossFade.module.css";

export type CrossFadeSpeed = "fast" | "timer";

export interface CrossFadeProps {
  value: string;
  speed?: CrossFadeSpeed;
}

export function CrossFade({
  value,
  speed = "fast",
}: CrossFadeProps): ReactElement {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState<string | null>(null);
  if (value !== current) {
    setPrevious(current);
    setCurrent(value);
  }
  return (
    <span
      key={current}
      className={styles["crossFade"]}
      data-speed={speed}
      data-leaving={previous ?? undefined}
    >
      <span className={styles["entering"]}>{current}</span>
    </span>
  );
}
