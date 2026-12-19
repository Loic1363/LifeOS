import type { ReactElement } from "react";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import type { TimePoint } from "./chart-geometry";
import styles from "./charts.module.css";
import { trendChartModel, type TrendChartSize } from "./trend-chart-model";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";

export interface TrendChartProps {
  summary: string;
  points: readonly TimePoint[];
  size?: TrendChartSize;
  emptyMessage?: string;
}

export function TrendChart({
  summary,
  points,
  size = "sm",
  emptyMessage,
}: TrendChartProps): ReactElement {
  const [plot, width] = useChartWidth();
  const style = useChartStyle();
  const { metrics: chartMetricsPx } = style;
  const model = trendChartModel({ points, width, size, style });
  return (
    <div
      ref={plot}
      className={styles["trend"]}
      data-size={size}
      role="img"
      aria-label={summary}
    >
      {model === null ? (
        <EmptySurface
          message={emptyMessage ?? style.wording.messages.charts.notEnoughData}
          size="sm"
        />
      ) : (
        <svg
          className={styles["canvas"]}
          viewBox={`0 0 ${String(model.box.outerWidth)} ${String(model.box.outerHeight)}`}
          aria-hidden="true"
        >
          <line
            className={styles["gridline"]}
            data-part="baseline"
            x1={model.box.left}
            x2={model.box.right}
            y1={model.box.bottom}
            y2={model.box.bottom}
          />
          {model.timeTicks.map((tick) => (
            <text
              key={tick.date.toISOString()}
              className={styles["tick"]}
              data-axis="time"
              x={tick.x}
              y={model.box.outerHeight - chartMetricsPx.labelGap}
            >
              {tick.label}
            </text>
          ))}
          <path
            className={styles["line"]}
            data-part="line"
            data-tone="muted"
            pathLength={1}
            d={model.path}
          />
          <g data-part="latest">
            <line
              className={styles["marker"]}
              x1={model.latest.x}
              x2={model.latest.x}
              y1={model.latest.y}
              y2={model.box.bottom}
            />
            <circle
              className={styles["point"]}
              cx={model.latest.x}
              cy={model.latest.y}
              r={chartMetricsPx.markerRadius}
            />
          </g>
        </svg>
      )}
    </div>
  );
}
