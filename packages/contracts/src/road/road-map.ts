import { z } from "zod";
import { roadLatitudeSchema, roadLongitudeSchema } from "./road.js";

export const ROAD_MAP_STATES = ["installed", "missing"] as const;
export const ROAD_MAP_ZOOM_HIGHEST = 22;
export const ROAD_MAP_VERSION_PATTERN = /^[0-9a-z-]{1,64}$/;

const WHOLE_NUMBER_PATTERN = /^(0|[1-9]\d{0,7})$/;

export const roadMapZoomSchema = z.int().min(0).max(ROAD_MAP_ZOOM_HIGHEST);
export const roadMapVersionSchema = z
  .string()
  .regex(ROAD_MAP_VERSION_PATTERN, "must be a map version");

export const roadMapBoundsSchema = z.strictObject({
  west: roadLongitudeSchema,
  south: roadLatitudeSchema,
  east: roadLongitudeSchema,
  north: roadLatitudeSchema,
});

export const roadMapInstalledSchema = z.strictObject({
  state: z.literal("installed"),
  version: roadMapVersionSchema,
  minZoom: roadMapZoomSchema,
  maxZoom: roadMapZoomSchema,
  bounds: roadMapBoundsSchema,
});

export const roadMapMissingSchema = z.strictObject({
  state: z.literal("missing"),
});

export const roadMapResponseSchema = z.discriminatedUnion("state", [
  roadMapInstalledSchema,
  roadMapMissingSchema,
]);

const tileNumberSchema = z
  .string()
  .regex(WHOLE_NUMBER_PATTERN, "must be a whole number");

export const roadMapTilePathSchema = z.strictObject({
  z: tileNumberSchema,
  x: tileNumberSchema,
  y: tileNumberSchema,
});

export const roadMapTileQuerySchema = z.strictObject({
  version: roadMapVersionSchema.optional(),
});

export type RoadMapState = (typeof ROAD_MAP_STATES)[number];
export type RoadMapBounds = z.infer<typeof roadMapBoundsSchema>;
export type RoadMapInstalled = z.infer<typeof roadMapInstalledSchema>;
export type RoadMapResponse = z.infer<typeof roadMapResponseSchema>;
export type RoadMapTilePath = z.infer<typeof roadMapTilePathSchema>;
export type RoadMapTileQuery = z.infer<typeof roadMapTileQuerySchema>;
