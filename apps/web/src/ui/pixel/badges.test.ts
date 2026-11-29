import { describe, expect, it } from "vitest";
import {
  BADGE_CATEGORIES,
  EXPLORED_BADGE_CATEGORIES,
  BADGE_CELL,
  BADGE_LOOKS,
  BADGE_TIERS,
  FAMILY_CATEGORIES,
  drawBadge,
  drawBadgeFrame,
  drawPictogram,
  fadedColor,
} from "./badges";
import type { PixelColor, PixelGrid } from "./grid";
import {
  FALLBACK_PICTOGRAM,
  PICTOGRAM_FAMILIES,
  PICTOGRAM_MAX_HEIGHT,
  PICTOGRAM_MAX_WIDTH,
  hasPictogram,
  pictogramOf,
} from "./pictograms";

const FAMILIES = [
  "running-distance",
  "longest-run",
  "runs",
  "running-best-period",
  "running-climb",
  "nights",
  "nights-in-a-row",
  "best-sleep-score",
  "deep-sleep",
  "kilograms-lost",
  "weigh-ins",
  "weigh-ins-in-a-row",
  "gym-sessions",
  "load-lifted",
  "repetitions",
  "best-set",
  "episodes",
  "pages-read",
  "words-learned",
  "books-finished",
  "words-from-one-source",
  "seasons-watched",
  "learning-days-in-a-row",
  "outings",
  "people-seen",
  "outings-in-a-period",
  "outings-with-one-person",
  "alcohol-free-days",
  "alcohol-free-days-in-a-row",
  "alcohol-free-periods",
  "water-days",
  "days-logged",
  "days-logged-in-a-row",
  "best-evolution-score",
  "weeks-at-target",
  "weeks-at-target-in-a-row",
  "plan-occurrences-done",
  "plan-occurrences-in-a-row",
  "plan-goals-reached",
];

const picture = (grid: PixelGrid): string => JSON.stringify(grid.rows());

function colorsOf(grid: PixelGrid): Set<PixelColor> {
  const colors = new Set<PixelColor>();
  grid.each((_x, _y, color) => colors.add(color));
  return colors;
}

describe("badge frames", () => {
  it("give each of the nine categories its own shape", () => {
    const frames = BADGE_CATEGORIES.map((category) =>
      picture(drawBadgeFrame(category, "bronze")),
    );
    expect(new Set(frames).size).toBe(9);
    expect(
      BADGE_CATEGORIES.map((category) => BADGE_LOOKS[category].shape),
    ).toEqual([
      "circle",
      "arch",
      "trapezoid",
      "octagon",
      "bookmark",
      "diamond",
      "cap",
      "square",
      "shield",
    ]);
  });

  it.each(BADGE_CATEGORIES)(
    "add something at every tier for %s",
    (category) => {
      const pixels = BADGE_TIERS.map((tier) => {
        const frame = drawBadgeFrame(category, tier);
        expect([frame.width, frame.height]).toEqual([BADGE_CELL, BADGE_CELL]);
        return picture(frame);
      });
      expect(new Set(pixels).size).toBe(BADGE_TIERS.length);
    },
  );

  it("carry a ribbon from gold, laurels from platinum and a gem on diamond", () => {
    const ribbon = (tier: (typeof BADGE_TIERS)[number]): boolean =>
      drawBadgeFrame("running", tier).get(11, 30) !== null;
    const laurel = (tier: (typeof BADGE_TIERS)[number]): boolean =>
      drawBadgeFrame("running", tier).get(2, 17) !== null;
    const gem = (tier: (typeof BADGE_TIERS)[number]): boolean =>
      drawBadgeFrame("running", tier).get(15, 1) !== null;
    expect(BADGE_TIERS.map(ribbon)).toEqual([false, false, true, true, true]);
    expect(BADGE_TIERS.map(laurel)).toEqual([false, false, false, true, true]);
    expect(BADGE_TIERS.map(gem)).toEqual([false, false, false, false, true]);
  });
});

describe("a locked badge", () => {
  it.each(BADGE_CATEGORIES)(
    "is grey without ink or area color for %s",
    (category) => {
      const locked = drawBadge({
        category,
        tier: "diamond",
        family: "weeks-at-target",
        locked: true,
      });
      expect([...colorsOf(locked)].sort()).toEqual(
        expect.arrayContaining(["paper", "shade", "tone"]),
      );
      expect(colorsOf(locked).has("ink")).toBe(false);
      expect(colorsOf(locked).has(BADGE_LOOKS[category].color)).toBe(false);
    },
  );

  it("keeps the frame of its tier", () => {
    const open = drawBadgeFrame("gym", "gold");
    const locked = drawBadgeFrame("gym", "gold", true);
    expect(locked.count()).toBe(open.count());
    expect(fadedColor("ink")).toBe("shade");
    expect(fadedColor("gym")).toBe("tone");
    expect(fadedColor("paper")).toBe("paper");
  });
});

describe("pictograms", () => {
  it("exist for every achievement family", () => {
    expect([...PICTOGRAM_FAMILIES].sort()).toEqual([...FAMILIES].sort());
    expect(FAMILIES.every(hasPictogram)).toBe(true);
  });

  it.each(FAMILIES)("%s fits in the badge and uses the legend", (family) => {
    const rows = pictogramOf(family);
    expect(rows.length).toBeLessThanOrEqual(PICTOGRAM_MAX_HEIGHT);
    expect(rows.length).toBeGreaterThanOrEqual(5);
    expect(new Set(rows.map((row) => row.length)).size).toBe(1);
    expect(rows[0]?.length).toBeLessThanOrEqual(PICTOGRAM_MAX_WIDTH);
    expect(rows.join("")).toMatch(/^[XoK.]+$/);
    expect(rows.join("")).toContain("X");
  });

  it("are all different", () => {
    const drawings = FAMILIES.map((family) => pictogramOf(family).join("/"));
    expect(new Set(drawings).size).toBe(FAMILIES.length);
  });

  it("fall back to a plain disc for an unknown family", () => {
    expect(hasPictogram("toString")).toBe(false);
    expect(pictogramOf("something-new")).toBe(FALLBACK_PICTOGRAM);
  });

  it("take the color of the category, ink for logging", () => {
    const colored = (
      category: (typeof BADGE_CATEGORIES)[number],
    ): PixelColor[] => [
      ...colorsOf(drawPictogram(category, pictogramOf("weeks-at-target"))),
    ];
    expect(colored("running")).toEqual(["activity"]);
    expect(colored("weight")).toEqual(["body"]);
    expect(colored("drinks")).toEqual(["drinks"]);
    expect(colored("logging")).toEqual(["ink"]);
    expect(
      [
        ...colorsOf(drawPictogram("plans", pictogramOf("plan-goals-reached"))),
      ].sort(),
    ).toEqual(["dark", "ink"]);
  });

  it("stay inside the body of the shapes they are drawn for", () => {
    const outside: string[] = [];
    for (const family of PICTOGRAM_FAMILIES) {
      for (const category of FAMILY_CATEGORIES[family]) {
        const body = drawBadgeFrame(category, "silver");
        drawPictogram(category, pictogramOf(family)).each((x, y) => {
          if (body.get(x, y) !== "paper") {
            outside.push(
              `${family} on ${category} at ${String(x)},${String(y)}`,
            );
          }
        });
      }
    }
    expect(outside).toEqual([]);
  });

  it("are drawn for at least one category each", () => {
    expect(Object.keys(FAMILY_CATEGORIES).sort()).toEqual([...FAMILIES].sort());
    expect(
      PICTOGRAM_FAMILIES.every(
        (family) => FAMILY_CATEGORIES[family].length > 0,
      ),
    ).toBe(true);
    expect(FAMILY_CATEGORIES["weeks-at-target"]).toEqual(
      EXPLORED_BADGE_CATEGORIES,
    );
    expect(FAMILY_CATEGORIES["plan-occurrences-done"]).toEqual(["plans"]);
  });
});
