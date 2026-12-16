import type { ReactElement } from "react";
import type { OverlayArea } from "./overlay-model";
import type { SeriesStrength } from "./series-chart-model";
import styles from "./SeriesChart.module.css";

export interface StrengthSwatchProps {
  area: OverlayArea;
  strength: SeriesStrength;
}

export function StrengthSwatch({
  area,
  strength,
}: StrengthSwatchProps): ReactElement {
  return (
    <svg
      className={styles["strengthSwatch"]}
      data-area={area}
      data-strength={strength}
      aria-hidden="true"
    >
      <rect className={styles["bar"]} width="100%" height="100%" />
    </svg>
  );
}
