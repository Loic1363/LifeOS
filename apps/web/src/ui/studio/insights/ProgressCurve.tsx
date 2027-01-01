import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import styles from "./ProgressCurve.module.css";
import { SeriesName } from "./SeriesName";

export interface ProgressPoint {
  readonly across: number;
  readonly up: number;
}

export interface ProgressWindow {
  readonly from: number;
  readonly to: number;
  readonly level: number | null;
  readonly text: string;
}

export interface ProgressPlot {
  readonly runs: readonly (readonly ProgressPoint[])[];
  readonly first: ProgressWindow;
  readonly last: ProgressWindow;
}

export interface ProgressCurveProps {
  label: string;
  color: string;
  name: string;
  plot: ProgressPlot | null;
  better: boolean;
  verdict: string;
  order: number;
}

const WIDTH = studioTabsSizesPx.insightsCurveWidth;
const HEIGHT = studioTabsSizesPx.insightsCurve;
const PAD = studioTabsSizesPx.insightsCurvePad;

export function progressPlace({ across, up }: ProgressPoint): {
  readonly x: number;
  readonly y: number;
} {
  return {
    x: PAD + across * (WIDTH - 2 * PAD),
    y: HEIGHT - PAD - up * (HEIGHT - 2 * PAD),
  };
}

export function progressLinePath(
  runs: readonly (readonly ProgressPoint[])[],
): string {
  return runs
    .flatMap((run) =>
      run.flatMap((point, index) => {
        const { x, y } = progressPlace(point);
        return [index === 0 ? "M" : "L", x, y];
      }),
    )
    .map(String)
    .join(" ");
}

function Band({ window }: { window: ProgressWindow }): ReactElement {
  const start = progressPlace({ across: window.from, up: 1 });
  const end = progressPlace({ across: window.to, up: 0 });
  return (
    <rect
      className={styles["band"]}
      x={start.x}
      y={start.y}
      width={Math.max(end.x - start.x, 1)}
      height={end.y - start.y}
      data-part="progress-band"
    />
  );
}

function Level({ window }: { window: ProgressWindow }): ReactElement | null {
  if (window.level === null) {
    return null;
  }
  const start = progressPlace({ across: window.from, up: window.level });
  const end = progressPlace({ across: window.to, up: window.level });
  return (
    <line
      className={styles["level"]}
      x1={start.x}
      x2={Math.max(end.x, start.x + 1)}
      y1={start.y}
      y2={start.y}
      data-part="progress-level"
    />
  );
}

export function ProgressCurve({
  label,
  color,
  name,
  plot,
  better,
  verdict,
  order,
}: ProgressCurveProps): ReactElement {
  return (
    <li
      className={styles["tile"]}
      data-better={better}
      aria-label={name}
      style={
        {
          "--tone": color,
          "--order": String(order),
          "--ratio": String(WIDTH / HEIGHT),
        } as CSSProperties
      }
    >
      <SeriesName label={label} color={color} />
      <span className={styles["plot"]} aria-hidden="true">
        {plot !== null && (
          <>
            <svg
              className={styles["svg"]}
              viewBox={[0, 0, WIDTH, HEIGHT].map(String).join(" ")}
            >
              <Band window={plot.first} />
              <Band window={plot.last} />
              {plot.runs.length > 0 && (
                <path
                  className={styles["curve"]}
                  d={progressLinePath(plot.runs)}
                  pathLength={1}
                  data-part="progress-curve"
                />
              )}
              <Level window={plot.first} />
              <Level window={plot.last} />
            </svg>
          </>
        )}
      </span>
      {plot !== null && (
        <span className={styles["values"]} aria-hidden="true">
          <span className={styles["first"]} data-part="progress-value">
            {plot.first.text}
          </span>
          <span className={styles["last"]} data-part="progress-value">
            {plot.last.text}
          </span>
        </span>
      )}
      <span className={styles["verdict"]}>{verdict}</span>
    </li>
  );
}
