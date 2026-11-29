import type { ReactElement } from "react";
import type { AreaName } from "../../style";
import styles from "./AreaMarker.module.css";

export type MarkerArea = AreaName | "neutral" | "home";

export type MarkerSize = "sm" | "md";

export interface AreaMarkerProps {
  area: MarkerArea;
  size?: MarkerSize;
  label?: string;
  outlined?: boolean;
}

export function AreaMarker({
  area,
  size = "sm",
  label,
  outlined = false,
}: AreaMarkerProps): ReactElement {
  const shared = {
    className: styles["marker"],
    "data-area": area,
    "data-size": size,
    "data-outlined": outlined,
  };
  return label === undefined ? (
    <span {...shared} aria-hidden="true" />
  ) : (
    <span {...shared} role="img" aria-label={label} />
  );
}
