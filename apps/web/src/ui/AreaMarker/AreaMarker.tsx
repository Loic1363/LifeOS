import {
  createContext,
  useContext,
  type ReactElement,
  type ReactNode,
} from "react";
import type { AreaName } from "../../style";
import styles from "./AreaMarker.module.css";

export type MarkerArea = AreaName | "neutral" | "home";

export type MarkerSize = "sm" | "md";

export type MarkerShape = "square" | "dot";

const MarkerShapeContext = createContext<MarkerShape>("square");

export interface MarkerShapeProviderProps {
  shape: MarkerShape;
  children: ReactNode;
}

export function MarkerShapeProvider({
  shape,
  children,
}: MarkerShapeProviderProps): ReactElement {
  return (
    <MarkerShapeContext.Provider value={shape}>
      {children}
    </MarkerShapeContext.Provider>
  );
}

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
  const shape = useContext(MarkerShapeContext);
  const shared = {
    className: styles["marker"],
    "data-area": area,
    "data-shape": shape,
    "data-size": size,
    "data-outlined": outlined,
  };
  return label === undefined ? (
    <span {...shared} aria-hidden="true" />
  ) : (
    <span {...shared} role="img" aria-label={label} />
  );
}
