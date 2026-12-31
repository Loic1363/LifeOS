import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import styles from "./PairScatter.module.css";

export interface ScatterPoint {
  readonly key: number;
  readonly across: number;
  readonly up: number;
}

export interface PairScatterProps {
  label: string;
  points: readonly ScatterPoint[];
  color: string;
  acrossLabel: string;
  upLabel: string;
}

const WIDTH = studioTabsSizesPx.insightsDetail;
const HEIGHT = studioTabsSizesPx.insightsScatter;
const PAD = studioTabsSizesPx.insightsScatterPad;

export function scatterPlace({ across, up }: ScatterPoint): {
  readonly x: number;
  readonly y: number;
} {
  return {
    x: PAD + across * (WIDTH - 2 * PAD),
    y: HEIGHT - PAD - up * (HEIGHT - 2 * PAD),
  };
}

export function PairScatter({
  label,
  points,
  color,
  acrossLabel,
  upLabel,
}: PairScatterProps): ReactElement {
  return (
    <figure
      className={styles["scatter"]}
      style={{ "--tone": color } as CSSProperties}
    >
      <figcaption className={styles["up"]}>↑ {upLabel}</figcaption>
      <svg
        className={styles["plot"]}
        viewBox={[0, 0, WIDTH, HEIGHT].map(String).join(" ")}
        role="img"
        aria-label={label}
      >
        <line
          className={styles["axis"]}
          x1={PAD}
          x2={WIDTH - PAD}
          y1={HEIGHT - PAD}
          y2={HEIGHT - PAD}
        />
        <line
          className={styles["axis"]}
          x1={PAD}
          x2={PAD}
          y1={PAD}
          y2={HEIGHT - PAD}
        />
        <g className={styles["points"]} data-part="scatter-points">
          {points.map((point) => {
            const { x, y } = scatterPlace(point);
            return (
              <circle
                key={point.key}
                className={styles["point"]}
                cx={x}
                cy={y}
                r={studioTabsSizesPx.insightsPoint}
              />
            );
          })}
        </g>
      </svg>
      <span className={styles["across"]} aria-hidden="true">
        {acrossLabel} →
      </span>
    </figure>
  );
}
