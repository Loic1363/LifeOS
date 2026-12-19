import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useTheme } from "../theme/ThemeProvider";
import { boundsOf } from "./route-geometry";
import { routeMapStyle, type RouteMapContent } from "./route-map-style";
import styles from "./RouteMap.module.css";
import type { StillMap } from "./still-map";
import { useWording } from "../wording/WordingProvider";

export const MAP_CREDIT = "© OpenStreetMap";
export const MAP_CREDIT_ADDRESS = "https://www.openstreetmap.org/copyright";
export interface RouteMapProps extends RouteMapContent {
  label: string;
  note?: string | undefined;
}

type Drawing = "waiting" | "drawn" | "failed";

export function RouteMap({
  background,
  lines,
  places,
  label,
  note,
}: RouteMapProps): ReactElement {
  const { mapFailed } = useWording().messages.today.road;
  const theme = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState<Drawing>("waiting");
  const style = useMemo(
    () => routeMapStyle({ background, lines, places }, theme),
    [background, lines, places, theme],
  );
  const bounds = useMemo(
    () => boundsOf([...lines.flat(), ...places]),
    [lines, places],
  );
  const marginPx = theme.scale.mapMetricsPx.fitMargin;

  useEffect(() => {
    let wanted = true;
    let map: StillMap | null = null;
    const draw = async (): Promise<void> => {
      const { drawStillMap } = await import("./still-map");
      const element = container.current;
      if (!wanted || element === null || bounds === null) {
        return;
      }
      map = drawStillMap({
        container: element,
        style,
        bounds,
        marginPx,
        onDrawn: () => {
          setDrawing("drawn");
        },
      });
    };
    draw().catch(() => {
      if (wanted) {
        setDrawing("failed");
      }
    });
    return () => {
      wanted = false;
      map?.remove();
    };
  }, [style, bounds, marginPx]);

  const shownNote = drawing === "failed" ? mapFailed : note;
  return (
    <div className={styles["frame"]} data-state={drawing}>
      <div
        ref={container}
        className={styles["map"]}
        role="img"
        aria-label={label}
      />
      {shownNote !== undefined && <p className={styles["note"]}>{shownNote}</p>}
      {background !== null && (
        <a
          className={styles["credit"]}
          href={MAP_CREDIT_ADDRESS}
          target="_blank"
          rel="noreferrer"
        >
          {MAP_CREDIT}
        </a>
      )}
    </div>
  );
}
