import { resolve } from "node:path";
import { REPOSITORY_ROOT } from "./milestones-configuration.js";

export interface RoadMapConfiguration {
  readonly file: string | null;
}

export const ROAD_MAP_CONFIGURATION = Symbol("RoadMapConfiguration");

export const ROAD_MAP_FILE_VARIABLE = "ROAD_MAP_FILE";

type Environment = Readonly<Record<string, string | undefined>>;

export function loadRoadMapConfiguration(
  environment: Environment,
  root: string = REPOSITORY_ROOT,
): RoadMapConfiguration {
  const path = environment[ROAD_MAP_FILE_VARIABLE]?.trim() ?? "";
  return { file: path === "" ? null : resolve(root, path) };
}
