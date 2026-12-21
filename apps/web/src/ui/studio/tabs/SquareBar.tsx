import type { CSSProperties, ReactElement } from "react";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { filledSharesOf } from "./square-stacks";
import styles from "./SquareBar.module.css";

export interface SquareBarProps {
  value: number;
  step: number;
  squares: number;
  mark: MatrixMark;
  reading: string;
  size?: "large" | "regular" | "small";
}

export function SquareBar({
  value,
  step,
  squares,
  mark,
  reading,
  size = "regular",
}: SquareBarProps): ReactElement {
  return (
    <div
      className={styles["bar"]}
      data-size={size}
      data-part="square-bar"
      role="img"
      aria-label={reading}
    >
      {filledSharesOf(value, step, squares).map((share, index) => (
        <span key={index} className={styles["square"]}>
          {share > 0 && (
            <span
              className={`${marks["mark"] ?? ""} ${styles["fill"] ?? ""}`}
              data-mark={mark}
              data-part="filled-square"
              style={{ "--share": String(share) } as CSSProperties}
            />
          )}
        </span>
      ))}
    </div>
  );
}
