import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import styles from "./ProgressCurve.module.css";
import { SeriesName } from "./SeriesName";

export interface ProgressCurveProps {
  label: string;
  color: string;
  name: string;
  firstText: string;
  lastText: string;
  rises: boolean | null;
  better: boolean;
  verdict: string;
  order: number;
}

const WIDTH = studioTabsSizesPx.insightsCurveWidth;
const HEIGHT = studioTabsSizesPx.insightsCurve;
const PAD = studioTabsSizesPx.insightsCurvePad;

export interface CurveEnds {
  readonly start: { readonly x: number; readonly y: number };
  readonly end: { readonly x: number; readonly y: number };
}

export function curveEnds(rises: boolean): CurveEnds {
  const low = HEIGHT - PAD;
  const high = PAD;
  return {
    start: { x: PAD, y: rises ? low : high },
    end: { x: WIDTH - PAD, y: rises ? high : low },
  };
}

export function curvePath(rises: boolean): string {
  const { start, end } = curveEnds(rises);
  const middle = WIDTH / 2;
  return [
    "M",
    start.x,
    start.y,
    "C",
    middle,
    start.y,
    middle,
    end.y,
    end.x,
    end.y,
  ]
    .map(String)
    .join(" ");
}

export function ProgressCurve({
  label,
  color,
  name,
  firstText,
  lastText,
  rises,
  better,
  verdict,
  order,
}: ProgressCurveProps): ReactElement {
  const ends = rises === null ? null : curveEnds(rises);
  return (
    <li
      className={styles["tile"]}
      data-better={better}
      data-rises={rises ?? "unknown"}
      aria-label={name}
      style={
        {
          "--tone": color,
          "--order": String(order),
          "--ratio": String(WIDTH / HEIGHT),
          "--edge-x": String(PAD / WIDTH),
          "--edge-y": String(PAD / HEIGHT),
        } as CSSProperties
      }
    >
      <SeriesName label={label} color={color} />
      <span className={styles["plot"]} aria-hidden="true">
        {ends !== null && rises !== null && (
          <svg
            className={styles["svg"]}
            viewBox={[0, 0, WIDTH, HEIGHT].map(String).join(" ")}
          >
            <path
              className={styles["curve"]}
              d={curvePath(rises)}
              pathLength={1}
              data-part="progress-curve"
            />
            <circle
              className={styles["start"]}
              cx={ends.start.x}
              cy={ends.start.y}
              r={studioTabsSizesPx.insightsCurveDot}
            />
            <circle
              className={styles["end"]}
              cx={ends.end.x}
              cy={ends.end.y}
              r={studioTabsSizesPx.insightsCurveDot}
            />
          </svg>
        )}
        <span className={styles["first"]}>{firstText}</span>
        <span className={styles["last"]}>{lastText}</span>
      </span>
      <span className={styles["verdict"]}>{verdict}</span>
    </li>
  );
}
