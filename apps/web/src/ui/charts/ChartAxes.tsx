import type { ReactElement } from "react";
import type { PlotBox, ValueTick } from "./chart-geometry";
import styles from "./charts.module.css";
import { useChartStyle } from "./use-chart-style";

export interface AxisLabel {
  readonly key: string;
  readonly x: number;
  readonly label: string;
}

export interface ChartAxesProps {
  box: PlotBox;
  valueTicks: readonly ValueTick[];
  labels: readonly AxisLabel[];
  formatTick: (value: number) => string;
}

export function ChartAxes({
  box,
  valueTicks,
  labels,
  formatTick,
}: ChartAxesProps): ReactElement {
  const { metrics: chartMetricsPx } = useChartStyle();
  return (
    <g>
      {valueTicks.map((tick) => (
        <g key={tick.value}>
          <line
            className={styles["gridline"]}
            x1={box.left}
            x2={box.right}
            y1={tick.y}
            y2={tick.y}
          />
          <text
            className={styles["tick"]}
            data-axis="value"
            x={box.left - chartMetricsPx.labelGap}
            y={tick.y}
          >
            {formatTick(tick.value)}
          </text>
        </g>
      ))}
      {labels.map((tick) => (
        <text
          key={tick.key}
          className={styles["tick"]}
          data-axis="time"
          x={tick.x}
          y={box.outerHeight - chartMetricsPx.labelGap}
        >
          {tick.label}
        </text>
      ))}
    </g>
  );
}

export type ReferenceLabelAlign = "start" | "end";

export interface ReferenceLineProps {
  box: PlotBox;
  y: number;
  label: string;
  labelY?: number | undefined;
  align?: ReferenceLabelAlign;
}

export function ReferenceLine({
  box,
  y,
  label,
  labelY,
  align = "end",
}: ReferenceLineProps): ReactElement {
  const { metrics: chartMetricsPx } = useChartStyle();
  return (
    <g data-part="reference">
      <line
        className={styles["reference"]}
        x1={box.left}
        x2={box.right}
        y1={y}
        y2={y}
      />
      <text
        className={styles["referenceLabel"]}
        data-align={align}
        x={align === "start" ? box.left + chartMetricsPx.labelGap : box.right}
        y={labelY ?? y - chartMetricsPx.labelGap}
      >
        {label}
      </text>
    </g>
  );
}
