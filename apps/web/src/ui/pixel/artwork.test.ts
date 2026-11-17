import { describe, expect, it } from "vitest";
import {
  NO_ARTWORK,
  type PixelArtwork,
  SHEET_FULL_CELLS,
  SHEET_IDLE_CELLS,
  artworkUrl,
  badgeArtwork,
  badgeFrameArtworkName,
  characterArtwork,
  pictogramArtworkName,
  sceneArtworkName,
  sheetCellIndex,
  sheetCells,
  sheetFrameShown,
  stageArtworkName,
  traitLayerArtworkName,
} from "./artwork";
import { type CharacterTraits, RESTING_TRAITS } from "./character";

const served = (...paths: string[]): PixelArtwork =>
  new Map(paths.map((path) => [path, `/api/artwork/files/${path}?v=1`]));

const BAD_MONTH: CharacterTraits = {
  sleep: 0,
  weight: 0,
  activity: 0,
  social: 0,
  gym: 0,
  learning: 1,
};

describe("artwork names", () => {
  it("follow the documented scheme", () => {
    expect(sceneArtworkName(4)).toBe("scenes/stage-4");
    expect(stageArtworkName(4)).toBe("character/stage-4");
    expect(traitLayerArtworkName(4, "sleep", 0)).toBe(
      "character/stage-4-sleep-heavy",
    );
    expect(traitLayerArtworkName(4, "weight", 2)).toBe(
      "character/stage-4-weight-lean",
    );
    expect(traitLayerArtworkName(4, "social", 1)).toBe(
      "character/stage-4-social-neutral",
    );
    expect(traitLayerArtworkName(4, "gym", 2)).toBe(
      "character/stage-4-gym-defined",
    );
    expect(traitLayerArtworkName(4, "learning", 1)).toBe(
      "character/stage-4-learning-glasses",
    );
    expect(traitLayerArtworkName(4, "learning", 0)).toBeNull();
    expect(badgeFrameArtworkName("running", "gold")).toBe(
      "badges/frames/running-gold",
    );
    expect(pictogramArtworkName("longest-run")).toBe(
      "badges/pictograms/longest-run",
    );
  });

  it("find a PNG first, then an SVG, and nothing otherwise", () => {
    const artwork = served(
      "scenes/stage-1.svg",
      "scenes/stage-2.svg",
      "scenes/stage-2.png",
    );
    expect(artworkUrl(artwork, "scenes/stage-1")).toBe(
      "/api/artwork/files/scenes/stage-1.svg?v=1",
    );
    expect(artworkUrl(artwork, "scenes/stage-2")).toBe(
      "/api/artwork/files/scenes/stage-2.png?v=1",
    );
    expect(artworkUrl(artwork, "scenes/stage-3")).toBeNull();
  });
});

describe("characterArtwork", () => {
  it("is empty without files, so the generator draws everything", () => {
    expect(characterArtwork(NO_ARTWORK, 4, RESTING_TRAITS)).toEqual({
      scene: null,
      stage: null,
      layers: [],
    });
  });

  it("picks the scene and the stage of the stage shown only", () => {
    const artwork = served("scenes/stage-4.png", "character/stage-5.png");
    expect(characterArtwork(artwork, 4, RESTING_TRAITS)).toEqual({
      scene: "/api/artwork/files/scenes/stage-4.png?v=1",
      stage: null,
      layers: [],
    });
    expect(characterArtwork(artwork, 5, RESTING_TRAITS).stage).toBe(
      "/api/artwork/files/character/stage-5.png?v=1",
    );
  });

  it("picks the layers of the current states, in a fixed order", () => {
    const artwork = served(
      "character/stage-4-learning-glasses.svg",
      "character/stage-4-sleep-heavy.png",
      "character/stage-4-sleep-light.png",
      "character/stage-4-gym-soft.png",
      "character/stage-4-weight-heavier.png",
      "character/stage-4-social-hunched.png",
      "character/stage-3-social-hunched.png",
    );
    expect(
      characterArtwork(artwork, 4, BAD_MONTH).layers.map(
        (layer) => layer.trait,
      ),
    ).toEqual(["weight", "gym", "social", "sleep", "learning"]);
    expect(characterArtwork(artwork, 4, RESTING_TRAITS).layers).toEqual([]);
  });
});

describe("badgeArtwork", () => {
  const badge = {
    category: "running",
    tier: "gold",
    family: "longest-run",
    locked: false,
  } as const;

  it("is empty without files", () => {
    expect(badgeArtwork(NO_ARTWORK, badge)).toEqual({
      frame: null,
      pictogram: null,
    });
  });

  it("takes the frame and the pictogram apart", () => {
    const artwork = served("badges/frames/running-gold.png");
    expect(badgeArtwork(artwork, badge)).toEqual({
      frame: {
        url: "/api/artwork/files/badges/frames/running-gold.png?v=1",
        faded: false,
      },
      pictogram: null,
    });
    expect(
      badgeArtwork(artwork, { ...badge, tier: "silver" }).frame,
    ).toBeNull();
  });

  it("fades a drawn part that has no locked version", () => {
    const artwork = served(
      "badges/frames/running-gold.png",
      "badges/pictograms/longest-run.png",
      "badges/pictograms/longest-run-locked.png",
    );
    expect(badgeArtwork(artwork, { ...badge, locked: true })).toEqual({
      frame: {
        url: "/api/artwork/files/badges/frames/running-gold.png?v=1",
        faded: true,
      },
      pictogram: {
        url: "/api/artwork/files/badges/pictograms/longest-run-locked.png?v=1",
        faded: false,
      },
    });
  });
});

describe("sprite sheets", () => {
  it("count their cells from the picture's proportions", () => {
    expect(sheetCells({ width: 48, height: 48 }, 48, 48)).toBe(1);
    expect(sheetCells({ width: 384, height: 48 }, 48, 48)).toBe(8);
    expect(sheetCells({ width: 1536, height: 48 }, 48, 48)).toBe(32);
    expect(sheetCells({ width: 3072, height: 96 }, 48, 48)).toBe(32);
    expect(sheetCells({ width: 0, height: 0 }, 48, 48)).toBe(1);
    expect([SHEET_IDLE_CELLS, SHEET_FULL_CELLS]).toEqual([8, 32]);
  });

  it("show one cell, the idle loop, or the idle loop and the three walks", () => {
    const walk = { animation: "walk", frame: 3, speed: 2 } as const;
    const idle = { animation: "idle", frame: 5, speed: 1 } as const;
    expect(sheetCellIndex(1, walk)).toBe(0);
    expect(sheetCellIndex(1, idle)).toBe(0);
    expect(sheetCellIndex(8, idle)).toBe(5);
    expect(sheetCellIndex(8, walk)).toBe(3);
    expect(sheetCellIndex(32, idle)).toBe(5);
    expect(sheetCellIndex(32, walk)).toBe(8 + 2 * 8 + 3);
    expect(sheetCellIndex(32, { ...walk, speed: 0, frame: 9 })).toBe(8 + 1);
    expect(sheetFrameShown(8, walk).animation).toBe("idle");
    expect(sheetFrameShown(1, walk)).toEqual({
      ...walk,
      animation: "idle",
      frame: 0,
    });
  });
});
