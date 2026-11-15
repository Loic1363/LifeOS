import type { ReactElement } from "react";
import styles from "./ScoreScale.module.css";

export interface ScoreScaleProps {
  label: string;
  min: number;
  max: number;
  value: number | null;
  onChange: (value: number | null) => void;
}

function scoresBetween(min: number, max: number): readonly number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

export function ScoreScale({
  label,
  min,
  max,
  value,
  onChange,
}: ScoreScaleProps): ReactElement {
  return (
    <div className={styles["scale"]} role="radiogroup" aria-label={label}>
      {scoresBetween(min, max).map((score) => (
        <button
          key={score}
          type="button"
          role="radio"
          className={styles["score"]}
          aria-checked={score === value}
          onClick={() => {
            onChange(score === value ? null : score);
          }}
        >
          {score}
        </button>
      ))}
    </div>
  );
}
