import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  type OverrideProbe,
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
      overridden: [],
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
      overridden: [],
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

  describe("with an overrides folder", () => {
    const OVERRIDES = resolve("/data/overrides");
    const probeFinding = (present: readonly string[]): OverrideProbe => ({
      isFile: (path) => present.includes(path),
      holdsEntries: (path) => present.includes(path),
    });

    it("takes each override that exists and keeps the default for the rest", () => {
      const achievements = join(OVERRIDES, "config", "achievements.json");
      const artwork = join(OVERRIDES, "artwork");

      expect(
        loadMilestonesConfiguration(
          { OVERRIDES_PATH: OVERRIDES },
          ROOT,
          probeFinding([achievements, artwork]),
        ),
      ).toEqual({
        catalogPath: achievements,
        missionsCatalogPath: join(ROOT, "config", "missions.json"),
        artworkPath: artwork,
        overridden: [achievements, artwork],
      });
    });

    it("keeps the defaults of the image when the folder holds nothing", () => {
      expect(
        loadMilestonesConfiguration(
          { OVERRIDES_PATH: OVERRIDES },
          ROOT,
          probeFinding([]),
        ),
      ).toEqual(loadMilestonesConfiguration({}, ROOT, probeFinding([])));
    });

    it("prefers an override to a path set in the environment", () => {
      const missions = join(OVERRIDES, "config", "missions.json");

      expect(
        loadMilestonesConfiguration(
          {
            OVERRIDES_PATH: OVERRIDES,
            MISSIONS_CATALOG_PATH: "private/my-missions.json",
          },
          ROOT,
          probeFinding([missions]),
        ).missionsCatalogPath,
      ).toBe(missions);
    });

    it("looks at the real folders by default: an empty artwork folder is no override", () => {
      const folder = mkdtempSync(join(tmpdir(), "lifeos-overrides-"));
      try {
        mkdirSync(join(folder, "artwork"));
        mkdirSync(join(folder, "config"));
        writeFileSync(join(folder, "config", "missions.json"), "[]");

        expect(
          loadMilestonesConfiguration({ OVERRIDES_PATH: folder }, ROOT),
        ).toMatchObject({
          missionsCatalogPath: join(folder, "config", "missions.json"),
          artworkPath: join(ROOT, "artwork"),
          overridden: [join(folder, "config", "missions.json")],
        });
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    });
  });
});
