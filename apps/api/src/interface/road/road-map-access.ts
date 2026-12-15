import type { RoadMapArchive } from "../../application/road-map/road-map-archive.js";
import type { RoadLog } from "../../application/road/road-source.js";
import {
  FileRoadMapArchive,
  NO_ROAD_MAP,
} from "../../infrastructure/road-map/file-road-map-archive.js";
import {
  ROAD_MAP_FILE_VARIABLE,
  type RoadMapConfiguration,
} from "../configuration/road-map-configuration.js";

export function createRoadMapArchive(
  { file }: RoadMapConfiguration,
  log: RoadLog,
): RoadMapArchive {
  return file === null ? NO_ROAD_MAP : new FileRoadMapArchive(file, log);
}

export async function roadMapNoticeOf(
  { file }: RoadMapConfiguration,
  archive: RoadMapArchive,
): Promise<string | null> {
  if (file === null) {
    return `${ROAD_MAP_FILE_VARIABLE} is not set: the road map has no background`;
  }
  return (await archive.describe()) === null
    ? `No map file could be read at ${ROAD_MAP_FILE_VARIABLE}: the road map has no background`
    : null;
}
