import type {
  MapTileAddress,
  MapZoomRange,
} from "../../domain/road/map-tile.js";

export interface RoadMapBounds {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface RoadMapDescription extends MapZoomRange {
  readonly version: string;
  readonly bounds: RoadMapBounds;
}

export type TileEncoding = "gzip" | "identity";

export interface RoadMapTile {
  readonly bytes: Uint8Array;
  readonly encoding: TileEncoding;
}

export interface RoadMapArchive {
  describe(): Promise<RoadMapDescription | null>;
  tile(address: MapTileAddress): Promise<RoadMapTile | null>;
}

export const ROAD_MAP_ARCHIVE = Symbol("RoadMapArchive");
