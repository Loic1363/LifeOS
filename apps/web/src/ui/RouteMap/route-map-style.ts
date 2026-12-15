import type {
  GeoJSONSourceSpecification,
  LayerSpecification,
  StyleSpecification,
  VectorSourceSpecification,
} from "maplibre-gl";
import type { Theme } from "../../style";
import {
  longitudeLatitude,
  type RouteBounds,
  type RouteLine,
  type RoutePoint,
} from "./route-geometry";

export interface MapBackground {
  readonly tiles: string;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly bounds: RouteBounds;
}

export interface RouteMapContent {
  readonly background: MapBackground | null;
  readonly lines: readonly RouteLine[];
  readonly places: readonly RoutePoint[];
}

const REGION = "region";
const TRACK = "track";
const PLACES = "places";

const GREEN_KINDS = [
  "forest",
  "wood",
  "park",
  "nature_reserve",
  "national_park",
  "protected_area",
  "grass",
  "grassland",
  "meadow",
  "scrub",
  "golf_course",
  "recreation_ground",
];
const MINOR_ROADS_FROM_ZOOM = 11;
const LABEL_OFFSET_EMS = 1.2;
const PLACE_SHAPE = "●";

function familiesOf(fontFamily: string): string[] {
  return fontFamily.split(",").map((name) => name.trim().replaceAll('"', ""));
}

function regionSource(background: MapBackground): VectorSourceSpecification {
  const { west, south, east, north } = background.bounds;
  return {
    type: "vector",
    tiles: [background.tiles],
    minzoom: background.minZoom,
    maxzoom: background.maxZoom,
    bounds: [west, south, east, north],
  };
}

function trackSource(lines: readonly RouteLine[]): GeoJSONSourceSpecification {
  return {
    type: "geojson",
    data: {
      type: "Feature",
      properties: {},
      geometry: {
        type: "MultiLineString",
        coordinates: lines.map((line) => line.map(longitudeLatitude)),
      },
    },
  };
}

function placesSource(
  places: readonly RoutePoint[],
): GeoJSONSourceSpecification {
  return {
    type: "geojson",
    data: {
      type: "Feature",
      properties: {},
      geometry: {
        type: "MultiPoint",
        coordinates: places.map(longitudeLatitude),
      },
    },
  };
}

function regionLayers({ map, scale }: Theme): LayerSpecification[] {
  const sizes = scale.mapMetricsPx;
  return [
    {
      id: "green",
      type: "fill",
      source: REGION,
      "source-layer": "landuse",
      filter: ["in", ["get", "kind"], ["literal", GREEN_KINDS]],
      paint: { "fill-color": map.green, "fill-antialias": false },
    },
    {
      id: "water",
      type: "fill",
      source: REGION,
      "source-layer": "water",
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "fill-color": map.water },
    },
    {
      id: "waterways",
      type: "line",
      source: REGION,
      "source-layer": "water",
      filter: ["==", ["geometry-type"], "LineString"],
      paint: { "line-color": map.water, "line-width": sizes.waterwayWidth },
    },
    {
      id: "minor-roads",
      type: "line",
      source: REGION,
      "source-layer": "roads",
      minzoom: MINOR_ROADS_FROM_ZOOM,
      filter: ["==", ["get", "kind"], "minor_road"],
      paint: { "line-color": map.road, "line-width": sizes.roadWidth },
    },
    {
      id: "major-roads",
      type: "line",
      source: REGION,
      "source-layer": "roads",
      filter: ["==", ["get", "kind"], "major_road"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": map.roadMajor, "line-width": sizes.roadWidth },
    },
    {
      id: "highways",
      type: "line",
      source: REGION,
      "source-layer": "roads",
      filter: ["==", ["get", "kind"], "highway"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": map.roadMajor, "line-width": sizes.highwayWidth },
    },
  ];
}

function townLayers({ map, scale }: Theme): LayerSpecification[] {
  const sizes = scale.mapMetricsPx;
  const label = scale.textStyles.tick;
  const fonts = familiesOf(scale.fontFamilies[label.family]);
  return [
    {
      id: "towns",
      type: "symbol",
      source: REGION,
      "source-layer": "places",
      filter: ["==", ["get", "kind"], "locality"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": fonts,
        "text-size": label.sizePx,
        "text-line-height": label.lineHeightPx / label.sizePx,
        "text-variable-anchor": ["center", "top", "bottom", "left", "right"],
        "text-radial-offset": LABEL_OFFSET_EMS,
        "symbol-sort-key": [
          "-",
          ["coalesce", ["to-number", ["get", "population_rank"]], 0],
        ],
      },
      paint: {
        "text-color": map.label,
        "text-halo-color": map.labelHalo,
        "text-halo-width": sizes.labelHaloWidth,
      },
    },
    {
      id: "room-for-places",
      type: "symbol",
      source: PLACES,
      layout: {
        "text-field": PLACE_SHAPE,
        "text-font": fonts,
        "text-size": label.lineHeightPx,
        "text-allow-overlap": true,
      },
      paint: { "text-opacity": 0 },
    },
  ];
}

function trackLayers({ map, scale }: Theme): LayerSpecification[] {
  const sizes = scale.mapMetricsPx;
  const rounded = { "line-cap": "round", "line-join": "round" } as const;
  return [
    {
      id: "track-casing",
      type: "line",
      source: TRACK,
      layout: rounded,
      paint: {
        "line-color": map.trackCasing,
        "line-width": sizes.trackCasingWidth,
      },
    },
    {
      id: "track",
      type: "line",
      source: TRACK,
      layout: rounded,
      paint: { "line-color": map.track, "line-width": sizes.trackWidth },
    },
  ];
}

function placeLayer({ map, scale }: Theme): LayerSpecification {
  const sizes = scale.mapMetricsPx;
  return {
    id: "places",
    type: "circle",
    source: PLACES,
    paint: {
      "circle-radius": sizes.markerRadius,
      "circle-color": map.marker,
      "circle-stroke-width": sizes.markerEdgeWidth,
      "circle-stroke-color": map.markerEdge,
    },
  };
}

export function routeMapStyle(
  { background, lines, places }: RouteMapContent,
  theme: Theme,
): StyleSpecification {
  const route = {
    [TRACK]: trackSource(lines),
    [PLACES]: placesSource(places),
  };
  const ground: LayerSpecification = {
    id: "ground",
    type: "background",
    paint: { "background-color": theme.map.ground },
  };
  return background === null
    ? {
        version: 8,
        sources: route,
        layers: [ground, ...trackLayers(theme), placeLayer(theme)],
      }
    : {
        version: 8,
        sources: { [REGION]: regionSource(background), ...route },
        layers: [
          ground,
          ...regionLayers(theme),
          ...trackLayers(theme),
          placeLayer(theme),
          ...townLayers(theme),
        ],
      };
}
