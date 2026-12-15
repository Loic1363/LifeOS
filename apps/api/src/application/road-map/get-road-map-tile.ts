import {
  type MapTileAddress,
  isOnTheGrid,
  zoomIsWithin,
} from "../../domain/road/map-tile.js";
import { invalidInput } from "../invalid-input-error.js";
import type { RoadMapArchive, RoadMapTile } from "./road-map-archive.js";

export type RoadMapTileAnswer =
  | { readonly state: "missing_map" }
  | { readonly state: "no_tile"; readonly version: string }
  | {
      readonly state: "tile";
      readonly version: string;
      readonly tile: RoadMapTile;
    };

const OUTSIDE_THE_ZOOMS = "must be a zoom of the installed map";
const OUTSIDE_THE_GRID = "must be a tile of this zoom";

export class GetRoadMapTile {
  constructor(private readonly archive: RoadMapArchive) {}

  async execute(address: MapTileAddress): Promise<RoadMapTileAnswer> {
    const map = await this.archive.describe();
    if (map === null) {
      return { state: "missing_map" };
    }
    if (!zoomIsWithin(address.z, map)) {
      throw invalidInput(["z"], OUTSIDE_THE_ZOOMS);
    }
    for (const axis of ["x", "y"] as const) {
      if (!isOnTheGrid(address[axis], address.z)) {
        throw invalidInput([axis], OUTSIDE_THE_GRID);
      }
    }
    const tile = await this.archive.tile(address);
    return tile === null
      ? { state: "no_tile", version: map.version }
      : { state: "tile", version: map.version, tile };
  }
}
