import { readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface MilestonesConfiguration {
  readonly catalogPath: string;
  readonly missionsCatalogPath: string;
  readonly artworkPath: string;
  readonly overridden: readonly string[];
}

export interface OverrideProbe {
  isFile(path: string): boolean;
  holdsEntries(path: string): boolean;
}

export const FOLDER_OVERRIDE_PROBE: OverrideProbe = {
  isFile: (path) =>
    statSync(path, { throwIfNoEntry: false })?.isFile() ?? false,
  holdsEntries: (path) =>
    (statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false) &&
    readdirSync(path).length > 0,
};

export const MILESTONES_CONFIGURATION = Symbol("MilestonesConfiguration");

export const ACHIEVEMENTS_CATALOG_PATH_VARIABLE = "ACHIEVEMENTS_CATALOG_PATH";
export const MISSIONS_CATALOG_PATH_VARIABLE = "MISSIONS_CATALOG_PATH";
export const ARTWORK_PATH_VARIABLE = "ARTWORK_PATH";
export const OVERRIDES_PATH_VARIABLE = "OVERRIDES_PATH";

export const ACHIEVEMENTS_OVERRIDE = "config/achievements.json";
export const MISSIONS_OVERRIDE = "config/missions.json";
export const ARTWORK_OVERRIDE = "artwork";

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

interface Overrides {
  readonly folder: string | null;
  readonly probe: OverrideProbe;
  readonly found: string[];
}

function overriddenFile(
  overrides: Overrides,
  name: string,
  configured: string,
): string {
  if (overrides.folder === null) {
    return configured;
  }
  const path = join(overrides.folder, name);
  if (!overrides.probe.isFile(path)) {
    return configured;
  }
  overrides.found.push(path);
  return path;
}

function overriddenFolder(
  overrides: Overrides,
  name: string,
  configured: string,
): string {
  if (overrides.folder === null) {
    return configured;
  }
  const path = join(overrides.folder, name);
  if (!overrides.probe.holdsEntries(path)) {
    return configured;
  }
  overrides.found.push(path);
  return path;
}

export function loadMilestonesConfiguration(
  environment: Environment,
  root: string = REPOSITORY_ROOT,
  probe: OverrideProbe = FOLDER_OVERRIDE_PROBE,
): MilestonesConfiguration {
  const overridesText = environment[OVERRIDES_PATH_VARIABLE]?.trim() ?? "";
  const overrides: Overrides = {
    folder: overridesText === "" ? null : resolve(root, overridesText),
    probe,
    found: [],
  };
  return {
    catalogPath: overriddenFile(
      overrides,
      ACHIEVEMENTS_OVERRIDE,
      pathFrom(
        environment,
        ACHIEVEMENTS_CATALOG_PATH_VARIABLE,
        DEFAULT_ACHIEVEMENTS_CATALOG_PATH,
        root,
      ),
    ),
    missionsCatalogPath: overriddenFile(
      overrides,
      MISSIONS_OVERRIDE,
      pathFrom(
        environment,
        MISSIONS_CATALOG_PATH_VARIABLE,
        DEFAULT_MISSIONS_CATALOG_PATH,
        root,
      ),
    ),
    artworkPath: overriddenFolder(
      overrides,
      ARTWORK_OVERRIDE,
      pathFrom(environment, ARTWORK_PATH_VARIABLE, DEFAULT_ARTWORK_PATH, root),
    ),
    overridden: overrides.found,
  };
}
