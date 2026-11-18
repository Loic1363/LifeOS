import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  REPOSITORY_ROOT,
  loadMilestonesConfiguration,
} from "./milestones-configuration.js";

const ROOT = resolve("/srv/lifeos");

describe("loadMilestonesConfiguration", () => {
  it("defaults to the two catalogues under config and to artwork at the repository root", () => {
    expect(loadMilestonesConfiguration({}, ROOT)).toEqual({
      catalogPath: join(ROOT, "config", "achievements.json"),
      missionsCatalogPath: join(ROOT, "config", "missions.json"),
      artworkPath: join(ROOT, "artwork"),
    });
    expect(
      loadMilestonesConfiguration(
        {
          ACHIEVEMENTS_CATALOG_PATH: "  ",
          MISSIONS_CATALOG_PATH: " ",
          ARTWORK_PATH: "",
        },
        ROOT,
      ),
    ).toEqual(loadMilestonesConfiguration({}, ROOT));
  });

  it("reads a path relative to the repository root", () => {
    expect(
      loadMilestonesConfiguration(
        {
          ACHIEVEMENTS_CATALOG_PATH: "private/my-achievements.json",
          MISSIONS_CATALOG_PATH: "private/my-missions.json",
          ARTWORK_PATH: " drawings ",
        },
        ROOT,
      ),
    ).toEqual({
      catalogPath: join(ROOT, "private", "my-achievements.json"),
      missionsCatalogPath: join(ROOT, "private", "my-missions.json"),
      artworkPath: join(ROOT, "drawings"),
    });
  });

  it("keeps an absolute path", () => {
    const elsewhere = resolve("/data/artwork");

    expect(
      loadMilestonesConfiguration({ ARTWORK_PATH: elsewhere }, ROOT)
        .artworkPath,
    ).toBe(elsewhere);
  });

  it("finds the repository root, where the catalogue of the repository lives", () => {
    expect(existsSync(join(REPOSITORY_ROOT, "package.json"))).toBe(true);
    expect(existsSync(loadMilestonesConfiguration({}).catalogPath)).toBe(true);
    expect(
      existsSync(loadMilestonesConfiguration({}).missionsCatalogPath),
    ).toBe(true);
  });
});
