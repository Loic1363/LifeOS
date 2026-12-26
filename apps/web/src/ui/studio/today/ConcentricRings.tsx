import {
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  studioTodayShares,
  studioTodaySizesPx,
  type AreaName,
} from "../../../style";
import {
  LENGTH_ATTRIBUTE,
  MOTION_ATTRIBUTE,
  ORDER_ATTRIBUTE,
  OWN_MOTION_ATTRIBUTE,
  useTodayEntrance,
} from "./today-motion";
import styles from "./today-parts.module.css";

export interface ConcentricRing {
  readonly key: string;
  readonly area: AreaName;
  readonly fraction: number | null;
}

export interface ConcentricRingsProps {
  readonly rings: readonly ConcentricRing[];
  readonly size: number;
  readonly summary: string;
  readonly figure: ReactNode;
  readonly line: string;
  readonly plays: boolean;
}

const QUARTER_TURN = -90;

export function ringStrokeOf(size: number): number {
  const sizes = studioTodaySizesPx;
  return Math.min(
    sizes.ringStrokeMost,
    Math.max(sizes.ringStrokeLeast, (size / 2) * studioTodayShares.ringStroke),
  );
}

export interface RingGeometry {
  readonly key: string;
  readonly area: AreaName;
  readonly radius: number;
  readonly length: number;
  readonly offset: number | null;
}

export function ringGeometryOf(
  rings: readonly ConcentricRing[],
  size: number,
): readonly RingGeometry[] {
  const stroke = ringStrokeOf(size);
  const outer = size / 2 - stroke / 2;
  return rings.map((ring, index) => {
    const radius = outer - index * (stroke + studioTodaySizesPx.ringGap);
    const length = 2 * Math.PI * radius;
    return {
      key: ring.key,
      area: ring.area,
      radius,
      length,
      offset:
        ring.fraction === null
          ? null
          : length * (1 - Math.min(1, Math.max(0, ring.fraction))),
    };
  });
}

export function ConcentricRings({
  rings,
  size,
  summary,
  figure,
  line,
  plays,
}: ConcentricRingsProps): ReactElement {
  const field = useRef<HTMLElement>(null);
  useTodayEntrance(field, plays, true);
  const stroke = ringStrokeOf(size);
  const centre = size / 2;
  const turn = `rotate(${String(QUARTER_TURN)} ${String(centre)} ${String(centre)})`;
  return (
    <figure
      ref={field}
      {...{ [OWN_MOTION_ATTRIBUTE]: "" }}
      className={styles["rings"]}
      aria-label={summary}
      style={{ "--ring-size": `${String(size)}px` } as CSSProperties}
    >
      <svg
        className={styles["ringField"]}
        width={size}
        height={size}
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        aria-hidden="true"
      >
        {ringGeometryOf(rings, size).map((ring, index) => (
          <g key={ring.key}>
            <circle
              className={styles["ringTrack"]}
              cx={centre}
              cy={centre}
              r={ring.radius}
              strokeWidth={stroke}
            />
            {ring.offset !== null && (
              <circle
                className={styles["ringArc"]}
                data-area={ring.area}
                data-part="ring-arc"
                cx={centre}
                cy={centre}
                r={ring.radius}
                strokeWidth={stroke}
                strokeDasharray={ring.length}
                strokeDashoffset={ring.offset}
                transform={turn}
                {...{
                  [MOTION_ATTRIBUTE]: "fill",
                  [ORDER_ATTRIBUTE]: index,
                  [LENGTH_ATTRIBUTE]: ring.length,
                }}
              />
            )}
          </g>
        ))}
      </svg>
      <figcaption className={styles["ringCentre"]} aria-hidden="true">
        <span className={styles["ringFigure"]}>{figure}</span>
        <span className={styles["ringLine"]}>{line}</span>
      </figcaption>
    </figure>
  );
}
