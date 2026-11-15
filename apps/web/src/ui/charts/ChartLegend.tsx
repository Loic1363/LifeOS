import type { ReactElement } from "react";
import type { StackTone } from "./bar-chart-model";
import styles from "./charts.module.css";

export interface ChartLegendItem {
  readonly label: string;
  readonly tone: StackTone;
}

export interface ChartLegendProps {
  label: string;
  items: readonly ChartLegendItem[];
}

export function ChartLegend({ label, items }: ChartLegendProps): ReactElement {
  return (
    <ul className={styles["legend"]} aria-label={label}>
      {items.map((item) => (
        <li key={item.label} className={styles["legendItem"]}>
          <span
            className={styles["legendSwatch"]}
            data-tone={item.tone}
            aria-hidden="true"
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
