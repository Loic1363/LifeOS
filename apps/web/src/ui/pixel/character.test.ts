import { describe, expect, it } from "vitest";
import {
  CHARACTER_CELL,
  type CharacterTraits,
  FEET_ROW,
  GROUND_ROW,
  IDLE_FRAMES,
  RESTING_TRAITS,
  STAGE_NAMES,
  STAGE_NUMBERS,
  WALK_FRAMES,
  drawCharacter,
  drawCharacterCell,
  drawProp,
} from "./character";
import type { PixelColor, PixelGrid } from "./grid";
import {
  SCENE_CHARACTER_OFFSET,
  SCENE_HEIGHT,
  SCENE_NAMES,
  SCENE_WIDTH,
  drawScene,
  drawSceneCell,
} from "./scenes";

const AVERAGE: CharacterTraits = { ...RESTING_TRAITS, sleep: 1, learning: 1 };

function colorsOf(grid: PixelGrid): Set<PixelColor> {
  const colors = new Set<PixelColor>();
  grid.each((_x, _y, color) => colors.add(color));
  return colors;
}

function countOf(grid: PixelGrid, wanted: PixelColor): number {
  let pixels = 0;
  grid.each((_x, _y, color) => {
    pixels += color === wanted ? 1 : 0;
  });
  return pixels;
}

function lowestRow(grid: PixelGrid): number {
  let lowest = -1;
  grid.each((_x, y) => {
    lowest = Math.max(lowest, y);
  });
  return lowest;
}

const picture = (grid: PixelGrid): string => JSON.stringify(grid.rows());

describe("the character", () => {
  it("has seven named stages in a 48 by 48 cell", () => {
    expect(STAGE_NUMBERS).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(STAGE_NAMES[1]).toBe("On all fours");
    expect(STAGE_NAMES[7]).toBe("At a desk with a computer");
    const { grid } = drawCharacter({ stage: 4, traits: AVERAGE });
    expect([grid.width, grid.height]).toEqual([CHARACTER_CELL, CHARACTER_CELL]);
  });

  it.each(STAGE_NUMBERS)("stands on row 43 at stage %i", (stage) => {
    expect(lowestRow(drawCharacter({ stage, traits: AVERAGE }).grid)).toBe(
      FEET_ROW,
    );
  });

  it.each(STAGE_NUMBERS)(
    "wears the four bands and the glasses at stage %i",
    (stage) => {
      const colors = colorsOf(drawCharacter({ stage, traits: AVERAGE }).grid);
      expect([...colors]).toEqual(
        expect.arrayContaining([
          "body",
          "activity",
          "gym",
          "social",
          "learning",
          "sleep",
        ]),
      );
    },
  );

  it("shows sleep under the eye: nothing, two pixels, then more", () => {
    const shadows = ([2, 1, 0] as const).map((sleep) =>
      countOf(
        drawCharacter({ stage: 7, traits: { ...RESTING_TRAITS, sleep } }).grid,
        "sleep",
      ),
    );
    expect(shadows).toEqual([0, 2, 5]);
  });

  it("puts the glasses on for learning only", () => {
    const frame = (learning: 0 | 1): number =>
      countOf(
        drawCharacter({ stage: 2, traits: { ...RESTING_TRAITS, learning } })
          .grid,
        "learning",
      );
    expect(frame(0)).toBe(0);
    expect(frame(1)).toBeGreaterThan(10);
  });

  it("lengthens the waist band with the silhouette", () => {
    const band = ([0, 1, 2] as const).map((weight) =>
      countOf(
        drawCharacter({ stage: 7, traits: { ...RESTING_TRAITS, weight } }).grid,
        "body",
      ),
    );
    expect(band[0]).toBeGreaterThan(band[1] ?? 0);
    expect(band[1]).toBeGreaterThanOrEqual(band[2] ?? 0);
  });

  it("changes the drawing with the gym and the social trait", () => {
    const drawn = (traits: Partial<CharacterTraits>): string =>
      picture(
        drawCharacter({ stage: 6, traits: { ...RESTING_TRAITS, ...traits } })
          .grid,
      );
    expect(
      new Set([drawn({ gym: 0 }), drawn({ gym: 1 }), drawn({ gym: 2 })]).size,
    ).toBe(3);
    expect(
      new Set([
        drawn({ social: 0 }),
        drawn({ social: 1 }),
        drawn({ social: 2 }),
      ]).size,
    ).toBe(3);
  });

  it("idles on three drawings: rest, breath and blink", () => {
    const frames = Array.from({ length: IDLE_FRAMES }, (_, frame) =>
      picture(drawCharacter({ stage: 5, traits: AVERAGE, frame }).grid),
    );
    expect(new Set(frames).size).toBe(3);
    expect(frames[0]).toBe(frames[1]);
    expect(frames[5]).not.toBe(frames[0]);
  });

  it("walks in eight frames, differently at each speed", () => {
    const strip = (activity: 0 | 1 | 2): string[] =>
      Array.from({ length: WALK_FRAMES }, (_, frame) =>
        picture(
          drawCharacter({
            stage: 6,
            traits: { ...AVERAGE, activity },
            animation: "walk",
            frame,
          }).grid,
        ),
      );
    expect(new Set(strip(1)).size).toBe(WALK_FRAMES);
    expect(strip(0)[2]).not.toBe(strip(1)[2]);
    expect(strip(1)[2]).not.toBe(strip(2)[2]);
  });

  it("tells where the eye is, lower when hunched", () => {
    const eye = (social: 0 | 1): number =>
      drawCharacter({ stage: 7, traits: { ...RESTING_TRAITS, social } }).anchors
        .eye.y;
    expect(eye(0)).toBeGreaterThan(eye(1));
  });
});

describe("a character cell", () => {
  it("adds the ground line and the prop of the stage when idle", () => {
    const idle = drawCharacterCell({ stage: 7, traits: AVERAGE });
    expect(idle.get(0, GROUND_ROW)).toBe("ground");
    expect(drawProp(7).count()).toBeGreaterThan(0);
    expect(drawProp(4).count()).toBeGreaterThan(0);
    expect(drawProp(1).count()).toBe(0);
    const bare = drawCharacterCell({
      stage: 7,
      traits: AVERAGE,
      ground: false,
    });
    expect(bare.get(0, GROUND_ROW)).toBeNull();
    expect(idle.count()).toBeGreaterThan(bare.count());
  });

  it("leaves the prop out while walking", () => {
    const walking = drawCharacterCell({
      stage: 7,
      traits: AVERAGE,
      animation: "walk",
      frame: 0,
      ground: false,
    });
    expect(walking.get(39, 22)).toBeNull();
    expect(drawProp(7).get(39, 22)).toBe("shade");
  });
});

describe("the scenes", () => {
  it.each(STAGE_NUMBERS)(
    "stage %i is 64 by 48 and only uses the light greys",
    (stage) => {
      const scene = drawScene(stage);
      expect([scene.width, scene.height]).toEqual([SCENE_WIDTH, SCENE_HEIGHT]);
      const colors = colorsOf(scene);
      expect(colors.has("ink")).toBe(false);
      expect(colors.has("dark")).toBe(false);
      expect(scene.get(0, GROUND_ROW)).toBe("ground");
      expect(SCENE_NAMES[stage]).not.toBe("");
    },
  );

  it("places the character eight pixels in", () => {
    const { anchors } = drawCharacter({ stage: 3, traits: AVERAGE });
    const cell = drawSceneCell({ stage: 3, traits: AVERAGE });
    expect(
      cell.get(anchors.eye.x + SCENE_CHARACTER_OFFSET, anchors.eye.y),
    ).toBe("ink");
    expect(
      new Set(STAGE_NUMBERS.map((stage) => picture(drawScene(stage)))).size,
    ).toBe(7);
  });
});
