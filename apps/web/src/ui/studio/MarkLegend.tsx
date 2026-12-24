import type { ReactElement } from "react";
import type { MatrixMark, DotMark } from "./chart-marks";
import styles from "./chart-marks.module.css";

export interface LegendEntry {
  readonly marks: readonly (MatrixMark | DotMark)[];
  readonly before?: string;
  readonly label: string;
}

export interface MarkLegendProps {
  label: string;
  entries: readonly LegendEntry[];
  inOneRow?: boolean;
  stacked?: boolean;
}

export function MarkLegend({
  label,
  entries,
  inOneRow = false,
  stacked = false,
}: MarkLegendProps): ReactElement {
  return (
    <ul
      className={styles["legend"]}
      aria-label={label}
      data-one-row={inOneRow || undefined}
      data-stacked={stacked || undefined}
    >
      {entries.map(({ marks, before, label: name }) => (
        <li key={name} className={styles["entry"]}>
          {before}
          <span className={styles["swatches"]} aria-hidden="true">
            {marks.map((mark) => (
              <span
                key={mark}
                className={`${styles["mark"] ?? ""} ${styles["swatch"] ?? ""}`}
                data-mark={mark}
              />
            ))}
          </span>
          {name}
        </li>
      ))}
    </ul>
  );
}
