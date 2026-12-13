import type { CSSProperties, ReactElement } from "react";
import type { AreaName } from "../../style";
import { radarModel, type RadarPoint } from "./radar-model";
import styles from "./RadarChart.module.css";

export interface RadarAxis {
  readonly key: string;
  readonly label: string;
  readonly area: AreaName;
  readonly fraction: number | null;
  readonly valueText: string;
  readonly detailText: string;
}

export interface RadarChartProps {
  readonly summary: string;
  readonly axes: readonly RadarAxis[];
}

function placedAt(point: RadarPoint): CSSProperties {
  return {
    ["--radar-x" as string]: `${String(point.x)}%`,
    ["--radar-y" as string]: `${String(point.y)}%`,
  };
}

export function RadarChart({ summary, axes }: RadarChartProps): ReactElement {
  const model = radarModel(axes.map((axis) => axis.fraction));
  return (
    <figure className={styles["radar"]} aria-label={summary}>
      <div className={styles["plot"]}>
        <svg
          className={styles["shape"]}
          viewBox={`0 0 ${String(model.width)} ${String(model.height)}`}
          aria-hidden="true"
          focusable="false"
        >
          {model.rings.map((points) => (
            <polygon key={points} className={styles["ring"]} points={points} />
          ))}
          {model.axes.map((axis, index) => (
            <line
              key={axes[index]?.key ?? index}
              className={styles["spoke"]}
              x1={model.center.x}
              y1={model.center.y}
              x2={axis.end.x}
              y2={axis.end.y}
            />
          ))}
          <polygon className={styles["reading"]} points={model.reading} />
        </svg>
        {model.axes.map((axis, index) => {
          const source = axes[index];
          return source === undefined ? null : (
            <span
              key={source.key}
              className={styles["vertex"]}
              data-area={source.area}
              data-missing={source.fraction === null}
              style={placedAt(axis.readingPercent)}
              aria-hidden="true"
            />
          );
        })}
        {model.axes.map((axis, index) => {
          const source = axes[index];
          return source === undefined ? null : (
            <p
              key={source.key}
              className={styles["label"]}
              data-area={source.area}
              data-vertical={axis.vertical}
              data-horizontal={axis.horizontal}
              style={placedAt(axis.endPercent)}
            >
              <span className={styles["name"]}>
                {source.label} {source.valueText}
              </span>
              <span className={styles["detail"]}>{source.detailText}</span>
            </p>
          );
        })}
      </div>
    </figure>
  );
}
