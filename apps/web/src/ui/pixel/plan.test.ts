import { describe, expect, it } from "vitest";
import { type CharacterArtwork, type ImageSize } from "./artwork";
import { drawBadgeFrame, drawPictogram } from "./badges";
import {
  type CharacterTraits,
  RESTING_TRAITS,
  drawCharacter,
  drawCharacterCell,
} from "./character";
import type { PixelColor, PixelGrid } from "./grid";
import { pictogramOf } from "./pictograms";
import {
  type ArtworkSizes,
  type CharacterView,
  type PixelPlan,
  type PlannedLayer,
  badgeArtworkUrls,
  characterArtworkUrls,
  characterSize,
  planBadge,
  planCharacter,
} from "./plan";
import { drawScene, drawSceneCell } from "./scenes";

const AVERAGE: CharacterTraits = { ...RESTING_TRAITS, sleep: 0, learning: 1 };

const VIEW: CharacterView = {
  stage: 4,
  traits: AVERAGE,
  animation: "idle",
  frame: 0,
  withScene: false,
  outline: false,
};

const NOTHING_DRAWN: CharacterArtwork = {
  scene: null,
  stage: null,
  layers: [],
};
const NOTHING_LOADED: ArtworkSizes = new Map<string, ImageSize | null>();
const CELL: ImageSize = { width: 48, height: 48 };

const picture = (grid: PixelGrid): string => JSON.stringify(grid.rows());

function flattened(plan: PixelPlan | null): string {
  if (plan === null) {
    return "nothing";
  }
  const rows: (PixelColor | null)[][] = Array.from(
    { length: plan.height },
    () => new Array<PixelColor | null>(plan.width).fill(null),
  );
  for (const layer of plan.layers) {
    if (layer.kind === "grid") {
      layer.grid.each((x, y, color) => {
        const row = rows[y];
        if (row !== undefined && layer.x + x < plan.width) {
          row[layer.x + x] = color;
        }
      });
    }
  }
  return JSON.stringify(rows);
}

const kinds = (plan: PixelPlan | null): string[] =>
  (plan?.layers ?? []).map((layer: PlannedLayer) =>
    layer.kind === "grid" ? "grid" : layer.url,
  );

describe("planCharacter without files", () => {
  it("is the generated cell with its ground line", () => {
    const plan = planCharacter(VIEW, NOTHING_DRAWN, NOTHING_LOADED);
    expect(flattened(plan)).toBe(
      picture(drawCharacterCell({ stage: 4, traits: AVERAGE })),
    );
    expect([plan?.width, plan?.height]).toEqual([48, 48]);
  });

  it("is the generated scene, 64 wide, when the scene is asked", () => {
    const walking = {
      ...VIEW,
      withScene: true,
      animation: "walk",
      frame: 3,
    } as const;
    const plan = planCharacter(walking, NOTHING_DRAWN, NOTHING_LOADED);
    expect(flattened(plan)).toBe(
      picture(
        drawSceneCell({
          stage: 4,
          traits: AVERAGE,
          animation: "walk",
          frame: 3,
        }),
      ),
    );
    expect(characterSize(walking)).toEqual({ width: 64, height: 48 });
  });

  it("is a flat grey figure without traits or ground for the outline", () => {
    const plan = planCharacter(
      { ...VIEW, outline: true, withScene: true },
      NOTHING_DRAWN,
      NOTHING_LOADED,
    );
    expect(flattened(plan)).toBe(
      picture(
        drawCharacterCell({
          stage: 4,
          traits: RESTING_TRAITS,
          ground: false,
        }).flat("tone"),
      ),
    );
    expect(plan?.width).toBe(48);
  });
});

describe("the palette of each layer", () => {
  const palettesOf = (plan: PixelPlan | null): string[] =>
    (plan?.layers ?? []).map((layer) =>
      layer.kind === "grid"
        ? `${layer.palette}${layer.rimmed ? ", rimmed" : ""}`
        : "image",
    );

  it("paints the character with its own palette and a possible rim, the ground and the prop with the theme", () => {
    expect(
      palettesOf(planCharacter(VIEW, NOTHING_DRAWN, NOTHING_LOADED)),
    ).toEqual(["scene", "scene", "figure, rimmed"]);
    expect(
      palettesOf(
        planCharacter(
          { ...VIEW, withScene: true, animation: "walk" },
          NOTHING_DRAWN,
          NOTHING_LOADED,
        ),
      ),
    ).toEqual(["scene", "figure, rimmed"]);
  });

  it("keeps the grey outline of the next stage in the palette of the theme", () => {
    expect(
      palettesOf(
        planCharacter(
          { ...VIEW, outline: true },
          NOTHING_DRAWN,
          NOTHING_LOADED,
        ),
      ),
    ).toEqual(["scene"]);
  });

  it("paints what is drawn over a stage file with the character palette, without a rim", () => {
    const artwork = { ...NOTHING_DRAWN, stage: "/stage-4.png" };
    expect(
      palettesOf(
        planCharacter(VIEW, artwork, new Map([["/stage-4.png", CELL]])),
      ),
    ).toEqual(["scene", "image", "figure"]);
  });

  it("paints badges with the palette of the theme", () => {
    expect(
      palettesOf(
        planBadge(
          {
            category: "running",
            tier: "gold",
            family: "longest-run",
            locked: false,
          },
          { frame: null, pictogram: null },
          NOTHING_LOADED,
        ),
      ),
    ).toEqual(["scene", "scene"]);
  });
});

describe("planCharacter with drawn files", () => {
  const scene = "/files/scenes/stage-4.png";
  const stage = "/files/character/stage-4.png";
  const glasses = "/files/character/stage-4-learning-glasses.png";
  const heavy = "/files/character/stage-4-sleep-heavy.png";

  it("waits until every file it needs has loaded or failed", () => {
    const artwork = { scene, stage, layers: [] };
    const sceneView = { ...VIEW, withScene: true };
    expect(characterArtworkUrls(sceneView, artwork)).toEqual([scene, stage]);
    expect(characterArtworkUrls(VIEW, artwork)).toEqual([stage]);
    expect(
      planCharacter(sceneView, artwork, new Map([[scene, CELL]])),
    ).toBeNull();
    expect(
      planCharacter(
        sceneView,
        artwork,
        new Map([
          [scene, CELL],
          [stage, null],
        ]),
      ),
    ).not.toBeNull();
  });

  it("falls back on the generator for a file that failed", () => {
    const artwork = { scene, stage, layers: [] };
    const sizes = new Map([
      [scene, null],
      [stage, null],
    ]);
    const sceneView = { ...VIEW, withScene: true };
    expect(flattened(planCharacter(sceneView, artwork, sizes))).toBe(
      picture(drawSceneCell({ stage: 4, traits: AVERAGE })),
    );
  });

  it("puts a drawn scene behind the generated character", () => {
    const plan = planCharacter(
      { ...VIEW, withScene: true },
      { scene, stage: null, layers: [] },
      new Map([[scene, { width: 64, height: 48 }]]),
    );
    expect(kinds(plan)).toEqual([scene, "grid", "grid"]);
    expect(plan?.layers[0]).toMatchObject({
      x: 0,
      width: 64,
      height: 48,
      cell: 0,
    });
    expect(plan?.layers[2]).toMatchObject({ x: 8 });
    expect(flattened(plan)).not.toBe(picture(drawScene(4)));
  });

  it("draws a drawn stage, then only bands, glasses and shadows over it", () => {
    const plan = planCharacter(
      { ...VIEW, traits: { ...AVERAGE, weight: 0, gym: 2, social: 0 } },
      { scene: null, stage, layers: [] },
      new Map([[stage, CELL]]),
    );
    expect(kinds(plan)).toEqual(["grid", stage, "grid"]);
    const overlay = plan?.layers[2];
    const expected = drawCharacter({ stage: 4, traits: AVERAGE }).grid.only([
      "waistBand",
      "ankleBand",
      "wristBand",
      "neckBand",
      "glasses",
      "eyes",
    ]);
    expect(overlay?.kind === "grid" ? picture(overlay.grid) : "").toBe(
      picture(expected),
    );
    const colors = new Set<PixelColor>();
    expected.each((_x, _y, color) => colors.add(color));
    expect([...colors].sort()).toEqual(
      ["activity", "body", "gym", "ink", "learning", "sleep", "social"].sort(),
    );
  });

  it("leaves the eyes of a rested character to the drawn stage", () => {
    const plan = planCharacter(
      { ...VIEW, traits: RESTING_TRAITS },
      { scene: null, stage, layers: [] },
      new Map([[stage, CELL]]),
    );
    const overlay = plan?.layers[2];
    const colors = new Set<PixelColor>();
    if (overlay?.kind === "grid") {
      overlay.grid.each((_x, _y, color) => colors.add(color));
    }
    expect([...colors].sort()).toEqual(["activity", "body", "gym", "social"]);
  });

  it("shows the cell of a sheet that the animation asks for", () => {
    const walking = { ...VIEW, animation: "walk", frame: 3 } as const;
    const artwork = { scene: null, stage, layers: [] };
    const cellOf = (width: number): unknown =>
      planCharacter(walking, artwork, new Map([[stage, { width, height: 48 }]]))
        ?.layers[1];
    expect(cellOf(48)).toMatchObject({ cells: 1, cell: 0 });
    expect(cellOf(384)).toMatchObject({ cells: 8, cell: 3 });
    expect(cellOf(1536)).toMatchObject({ cells: 32, cell: 8 + 8 + 3 });
  });

  it("draws trait layers last, and the generator rests those traits", () => {
    const plan = planCharacter(
      VIEW,
      {
        scene: null,
        stage: null,
        layers: [
          { trait: "sleep", url: heavy },
          { trait: "learning", url: glasses },
        ],
      },
      new Map([
        [heavy, CELL],
        [glasses, { width: 384, height: 48 }],
      ]),
    );
    expect(kinds(plan)).toEqual(["grid", "grid", "grid", heavy, glasses]);
    expect(flattened(plan)).toBe(
      picture(drawCharacterCell({ stage: 4, traits: RESTING_TRAITS })),
    );
  });

  it("turns a drawn stage into the grey outline", () => {
    const plan = planCharacter(
      { ...VIEW, outline: true },
      { scene, stage, layers: [{ trait: "sleep", url: heavy }] },
      new Map([[stage, { width: 384, height: 48 }]]),
    );
    expect(plan?.layers).toEqual([
      {
        kind: "image",
        url: stage,
        x: 0,
        width: 48,
        height: 48,
        cells: 8,
        cell: 0,
        faded: false,
        flat: "tone",
      },
    ]);
  });
});

describe("planBadge", () => {
  const badge = {
    category: "sleep",
    tier: "platinum",
    family: "nights",
    locked: false,
  } as const;
  const frame = "/files/badges/frames/sleep-platinum.png";

  it("is the generated frame and pictogram without files", () => {
    const plan = planBadge(
      badge,
      { frame: null, pictogram: null },
      NOTHING_LOADED,
    );
    expect([plan?.width, plan?.height]).toEqual([32, 32]);
    expect(flattened(plan)).toBe(
      picture(
        drawBadgeFrame("sleep", "platinum").blit(
          drawPictogram("sleep", pictogramOf("nights")),
        ),
      ),
    );
  });

  it("replaces one part and keeps the other generated", () => {
    const artwork = { frame: { url: frame, faded: true }, pictogram: null };
    expect(badgeArtworkUrls(artwork)).toEqual([frame]);
    expect(planBadge(badge, artwork, NOTHING_LOADED)).toBeNull();
    const plan = planBadge(
      { ...badge, locked: true },
      artwork,
      new Map([[frame, { width: 32, height: 32 }]]),
    );
    expect(kinds(plan)).toEqual([frame, "grid"]);
    expect(plan?.layers[0]).toMatchObject({
      faded: true,
      flat: null,
      width: 32,
    });
    expect(flattened(plan)).toBe(
      picture(drawPictogram("sleep", pictogramOf("nights"), true)),
    );
  });

  it("draws the generated frame when the file failed", () => {
    const plan = planBadge(
      badge,
      { frame: { url: frame, faded: false }, pictogram: null },
      new Map([[frame, null]]),
    );
    expect(kinds(plan)).toEqual(["grid", "grid"]);
  });
});
