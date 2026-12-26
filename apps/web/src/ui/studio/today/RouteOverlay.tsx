import { useRef, type ReactElement } from "react";
import { studioTodaySizesPx } from "../../../style";
import {
  boundsOf,
  type MapProjection,
  type RouteLine,
  type RoutePoint,
} from "../../RouteMap/route-geometry";
import { nameSideOf } from "../../RouteMap/route-map-style";
import {
  MOTION_ATTRIBUTE,
  OWN_MOTION_ATTRIBUTE,
  SPAN_ATTRIBUTE,
  START_ATTRIBUTE,
  useTodayEntrance,
} from "./today-motion";
import styles from "./today-parts.module.css";

export interface OverlayPlace extends RoutePoint {
  readonly key: string;
  readonly name: string | null;
  readonly home: boolean;
}

export interface RouteOverlayProps {
  readonly lines: readonly RouteLine[];
  readonly places: readonly OverlayPlace[];
  readonly project: MapProjection;
  readonly plays: boolean;
}

const DECIMALS = 1;

function coordinate(value: number): string {
  return value.toFixed(DECIMALS);
}

export interface DrawnLine {
  readonly path: string;
  readonly start: number;
  readonly span: number;
}

export function drawnLinesOf(
  lines: readonly RouteLine[],
  project: MapProjection,
): readonly DrawnLine[] {
  const projected = lines.map((line) => line.map(project));
  const lengths = projected.map((points) =>
    points.reduce(
      (total, point, index) =>
        index === 0
          ? 0
          : total +
            Math.hypot(
              point.x - (points[index - 1]?.x ?? point.x),
              point.y - (points[index - 1]?.y ?? point.y),
            ),
      0,
    ),
  );
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let before = 0;
  return projected.map((points, index) => {
    const length = lengths[index] ?? 0;
    const line = {
      path: points
        .map(
          ({ x, y }, step) =>
            `${step === 0 ? "M" : "L"}${coordinate(x)} ${coordinate(y)}`,
        )
        .join(""),
      start: total === 0 ? 0 : before / total,
      span: total === 0 ? 1 / projected.length : length / total,
    };
    before += length;
    return line;
  });
}

export function RouteOverlay({
  lines,
  places,
  project,
  plays,
}: RouteOverlayProps): ReactElement {
  const field = useRef<SVGSVGElement>(null);
  useTodayEntrance(field, plays, true);
  const sizes = studioTodaySizesPx;
  const ordered = [...places].sort(
    (first, second) => Number(first.home) - Number(second.home),
  );
  const bounds = boundsOf([...lines.flat(), ...places]);
  const middle = bounds === null ? 0 : (bounds.west + bounds.east) / 2;
  return (
    <svg
      ref={field}
      className={styles["overlay"]}
      data-part="route-overlay"
      {...{ [OWN_MOTION_ATTRIBUTE]: "" }}
    >
      {drawnLinesOf(lines, project).map((line, index) => (
        <path
          key={String(index)}
          className={styles["route"]}
          data-part="route"
          d={line.path}
          pathLength={1}
          strokeWidth={sizes.routeWidth}
          {...{
            [MOTION_ATTRIBUTE]: "draw",
            [START_ATTRIBUTE]: line.start,
            [SPAN_ATTRIBUTE]: line.span,
          }}
        />
      ))}
      {ordered.map((place) => {
        const { x, y } = project(place);
        return place.home ? (
          <g key={place.key} data-part="home">
            <circle
              className={styles["homeHalo"]}
              cx={x}
              cy={y}
              r={sizes.homeRadius}
            />
            <circle
              className={styles["home"]}
              cx={x}
              cy={y}
              r={sizes.homeRadius}
              strokeWidth={sizes.markerEdge}
            />
          </g>
        ) : (
          <circle
            key={place.key}
            className={styles["place"]}
            data-part="place"
            cx={x}
            cy={y}
            r={sizes.markerRadius}
            strokeWidth={sizes.markerEdge}
          />
        );
      })}
      {places.map((place) => {
        if (place.name === null) {
          return null;
        }
        const { x, y } = project(place);
        const east = nameSideOf(place, middle) === "right";
        return (
          <text
            key={`${place.key}-name`}
            className={styles["placeLabel"]}
            data-part="place-name"
            x={east ? x - sizes.labelOffset : x + sizes.labelOffset}
            y={y}
            textAnchor={east ? "end" : "start"}
            dominantBaseline="middle"
          >
            {place.name}
          </text>
        );
      })}
    </svg>
  );
}
