import { Map as DrawnMap, setWorkerUrl } from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { ownRequest } from "./own-requests";
import type { MapProjection, RouteBounds } from "./route-geometry";

export interface StillMapOptions {
  readonly container: HTMLElement;
  readonly style: StyleSpecification;
  readonly bounds: RouteBounds;
  readonly marginPx: number;
  readonly onDrawn: () => void;
  readonly onView?: ((project: MapProjection) => void) | undefined;
}

export interface StillMap {
  readonly remove: () => void;
}

const CLOSEST_ZOOM = 14;

setWorkerUrl(new URL(workerUrl, window.location.href).href);

export function drawStillMap({
  container,
  style,
  bounds,
  marginPx,
  onDrawn,
  onView,
}: StillMapOptions): StillMap {
  const corners: [[number, number], [number, number]] = [
    [bounds.west, bounds.south],
    [bounds.east, bounds.north],
  ];
  const fit = { padding: marginPx, maxZoom: CLOSEST_ZOOM };
  const map = new DrawnMap({
    container,
    style,
    bounds: corners,
    fitBoundsOptions: fit,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    renderWorldCopies: false,
    transformRequest: (address) => ownRequest(address, window.location.origin),
  });
  const keepTheRestOfTheMap = (): void => undefined;
  const tellTheView = (): void => {
    onView?.(({ latitude, longitude }) => {
      const { x, y } = map.project([longitude, latitude]);
      return { x, y };
    });
  };
  map.on("error", keepTheRestOfTheMap);
  map.on("resize", () => {
    map.fitBounds(corners, { ...fit, animate: false });
    tellTheView();
  });
  map.once("load", tellTheView);
  map.once("idle", onDrawn);
  return {
    remove: () => {
      map.remove();
    },
  };
}
