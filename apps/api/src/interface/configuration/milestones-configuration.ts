import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface MilestonesConfiguration {
  readonly catalogPath: string;
  readonly missionsCatalogPath: string;
  readonly artworkPath: string;
}

export const MILESTONES_CONFIGURATION = Symbol("MilestonesConfiguration");

export const ACHIEVEMENTS_CATALOG_PATH_VARIABLE = "ACHIEVEMENTS_CATALOG_PATH";
export const MISSIONS_CATALOG_PATH_VARIABLE = "MISSIONS_CATALOG_PATH";
export const ARTWORK_PATH_VARIABLE = "ARTWORK_PATH";

export const DEFAULT_ACHIEVEMENTS_CATALOG_PATH = "config/achievements.json";
export const DEFAULT_MISSIONS_CATALOG_PATH = "config/missions.json";
export const DEFAULT_ARTWORK_PATH = "artwork";

export const REPOSITORY_ROOT = fileURLToPath(
  new URL("../../../../../", import.meta.url),
);

type Environment = Readonly<Record<string, string | undefined>>;

function pathFrom(
  environment: Environment,
  name: string,
  fallback: string,
  root: string,
): string {
  const value = environment[name]?.trim() ?? "";
  return resolve(root, value === "" ? fallback : value);
}

export function loadMilestonesConfiguration(
  environment: Environment,
  root: string = REPOSITORY_ROOT,
): MilestonesConfiguration {
  return {
    catalogPath: pathFrom(
      environment,
      ACHIEVEMENTS_CATALOG_PATH_VARIABLE,
      DEFAULT_ACHIEVEMENTS_CATALOG_PATH,
      root,
    ),
    missionsCatalogPath: pathFrom(
      environment,
      MISSIONS_CATALOG_PATH_VARIABLE,
      DEFAULT_MISSIONS_CATALOG_PATH,
      root,
    ),
    artworkPath: pathFrom(
      environment,
      ARTWORK_PATH_VARIABLE,
      DEFAULT_ARTWORK_PATH,
      root,
    ),
  };
}
