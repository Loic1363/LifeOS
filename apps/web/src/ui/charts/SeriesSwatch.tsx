import type { ReactElement } from "react";
import styles from "./OverlayChart.module.css";
import type { LinePattern, OverlayArea } from "./overlay-model";

export interface SeriesSwatchProps {
  area: OverlayArea;
  pattern: LinePattern;
}

export function SeriesSwatch({
  area,
  pattern,
}: SeriesSwatchProps): ReactElement {
  return (
    <svg
      className={styles["swatch"]}
      data-area={area}
      data-pattern={pattern}
      aria-hidden="true"
    >
      <line className={styles["line"]} x1="0" x2="100%" y1="50%" y2="50%" />
    </svg>
  );
}
