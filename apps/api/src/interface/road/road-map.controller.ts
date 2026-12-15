import { Controller, Get, Inject, Param, Query, Res } from "@nestjs/common";
import type {
  RoadMapResponse,
  RoadMapTilePath,
  RoadMapTileQuery,
} from "@lifeos/contracts";
import type { ServerResponse } from "node:http";
import {
  type RoadMapTileAnswer,
  GetRoadMapTile,
} from "../../application/road-map/get-road-map-tile.js";
import {
  ROAD_MAP_ARCHIVE,
  type RoadMapArchive,
} from "../../application/road-map/road-map-archive.js";
import {
  roadMapTilePathPipe,
  roadMapTileQueryPipe,
} from "../validation/contract-pipes.js";

export const MAP_TILE_MEDIA_TYPE = "application/vnd.mapbox-vector-tile";
export const CURRENT_TILE_CACHE_CONTROL =
  "private, max-age=31536000, immutable";
export const OTHER_TILE_CACHE_CONTROL = "private, no-cache";
export const MAP_CACHE_CONTROL = "no-store";

const FOUND = 200;
const NO_CONTENT = 204;
const NOT_FOUND = 404;

function cacheControlOf(
  answer: RoadMapTileAnswer,
  askedVersion: string | undefined,
): string {
  if (answer.state === "missing_map") {
    return MAP_CACHE_CONTROL;
  }
  return answer.state === "tile" && answer.version === askedVersion
    ? CURRENT_TILE_CACHE_CONTROL
    : OTHER_TILE_CACHE_CONTROL;
}

@Controller("road/map")
export class RoadMapController {
  constructor(
    @Inject(ROAD_MAP_ARCHIVE) private readonly archive: RoadMapArchive,
    @Inject(GetRoadMapTile) private readonly getTile: GetRoadMapTile,
  ) {}

  @Get()
  async map(
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<RoadMapResponse> {
    response.setHeader("Cache-Control", MAP_CACHE_CONTROL);
    const map = await this.archive.describe();
    return map === null ? { state: "missing" } : { state: "installed", ...map };
  }

  @Get("tiles/:z/:x/:y")
  async tile(
    @Param(roadMapTilePathPipe) path: RoadMapTilePath,
    @Query(roadMapTileQueryPipe) query: RoadMapTileQuery,
    @Res() response: ServerResponse,
  ): Promise<void> {
    const answer = await this.getTile.execute({
      z: Number(path.z),
      x: Number(path.x),
      y: Number(path.y),
    });
    response.setHeader("Cache-Control", cacheControlOf(answer, query.version));
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (answer.state !== "tile") {
      response.statusCode =
        answer.state === "missing_map" ? NOT_FOUND : NO_CONTENT;
      response.end();
      return;
    }
    const { bytes, encoding } = answer.tile;
    response.statusCode = FOUND;
    response.setHeader("Content-Type", MAP_TILE_MEDIA_TYPE);
    response.setHeader("Content-Length", String(bytes.length));
    if (encoding === "gzip") {
      response.setHeader("Content-Encoding", encoding);
    }
    response.end(bytes);
  }
}
