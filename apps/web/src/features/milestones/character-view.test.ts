import { ACHIEVEMENT_FAMILIES } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { CHARACTER, NEW_CHARACTER } from "../../../test/character-fixtures";
import { areaNames } from "../../style";
import { PICTOGRAM_FAMILIES, hasPictogram } from "../../ui";
import {
  TRAIT_AREAS,
  badgeRow,
  badgesLine,
  categoryRow,
  characterLabel,
  characterTraits,
  levelFraction,
  levelTitle,
  levelUpRow,
  nextLevelLine,
  nextStageDetail,
  nextStageTitle,
  pendingLine,
  stageLine,
  stageNumberOf,
  traitRow,
  xpOfLevelLine,
} from "./character-view";

function known<Item>(item: Item | null | undefined): Item {
  if (item === null || item === undefined) {
    throw new Error("The fixture misses an item");
  }
  return item;
}

describe("the level of the character", () => {
  it("states the stage, the level and the experience as the page shows them", () => {
    expect(stageLine(CHARACTER)).toBe("Stage 4 of 7, gathering fruit");
    expect(levelTitle(CHARACTER)).toBe("Character level 12");
    expect(xpOfLevelLine(CHARACTER)).toBe("2,340 / 3,000 XP");
    expect(nextLevelLine(CHARACTER)).toBe("660 XP to Character level 13");
    expect(levelFraction(CHARACTER)).toBeCloseTo(0.78, 6);
  });

  it("names the days whose experience is pending, today first", () => {
    expect(pendingLine(CHARACTER)).toBe(
      "Pending: +84 XP today, +79 XP yesterday",
    );
    expect(
      pendingLine({
        ...CHARACTER,
        pendingXp: [{ date: "2026-11-08", xp: 61 }],
      }),
    ).toBe("Pending: +61 XP on Sun 8 Nov");
    expect(pendingLine(NEW_CHARACTER)).toBeNull();
  });

  it("keeps a stage number the drawing knows", () => {
    expect(stageNumberOf(4)).toBe(4);
    expect(stageNumberOf(12)).toBe(1);
  });
});

describe("the traits", () => {
  it("gives each trait the colour of its area", () => {
    expect(
      Object.values(TRAIT_AREAS).every((area) => areaNames.includes(area)),
    ).toBe(true);
    expect(TRAIT_AREAS.weight).toBe("body");
  });

  it("states a trait in plain words with its figure and the next threshold", () => {
    expect(CHARACTER.traits.slice(0, 2).map(traitRow)).toEqual([
      {
        trait: "sleep",
        area: "sleep",
        label: "Sleep",
        text: "light shadows, 6 h 40 average",
        next: "gone from 7 h",
      },
      {
        trait: "weight",
        area: "body",
        label: "Weight",
        text: "middle silhouette, 10.5 of 31.5 kg lost",
        next: "leaner from 21 kg lost",
      },
    ]);
  });

  it('says "No data" for a trait that keeps its state without data', () => {
    expect(traitRow(known(CHARACTER.traits[5]))).toEqual({
      trait: "learning",
      area: "learning",
      label: "Learning",
      text: "glasses on",
      next: "No data",
    });
    expect(traitRow(known(NEW_CHARACTER.traits[1])).next).toBe("No target");
  });

  it("hands the states to the drawing", () => {
    expect(characterTraits(CHARACTER.traits)).toEqual({
      sleep: 1,
      weight: 1,
      activity: 2,
      social: 2,
      gym: 1,
      learning: 1,
    });
    expect(characterTraits([])).toEqual({
      sleep: 0,
      weight: 0,
      activity: 0,
      social: 0,
      gym: 0,
      learning: 0,
    });
    expect(characterLabel(CHARACTER)).toBe(
      "Your character at stage 4, gathering fruit",
    );
  });
});

describe("the next stage, the level-ups and the badges", () => {
  it("states the next stage with its level and the experience left", () => {
    const next = known(CHARACTER.nextStage);

    expect(nextStageTitle(next)).toBe("First clothes and a tool");
    expect(nextStageDetail(next)).toBe("at level 16, 11,160 XP from here");
  });

  it("states a level-up with its date, and the stage it opened", () => {
    expect(CHARACTER.levelUps.map(levelUpRow)).toEqual([
      {
        level: 12,
        title: "Character level 12, and stage 4",
        date: "Thu 22 Oct",
      },
      { level: 11, title: "Character level 11", date: "Wed 23 Sep" },
    ]);
  });

  it("states a badge with its tier and its date", () => {
    expect(badgeRow(known(CHARACTER.latestBadges[0])).detail).toBe(
      "Silver, Sun 8 Nov",
    );
    expect(badgesLine(CHARACTER)).toBe("23 of 350 unlocked");
  });

  it("states a category with its count and its best tier", () => {
    expect(categoryRow(known(CHARACTER.categories[0]))).toMatchObject({
      label: "Running",
      count: "6 of 16",
      badgeLabel: "Running, silver at best",
    });
    expect(categoryRow(known(CHARACTER.categories[1]))).toMatchObject({
      label: "Sleep",
      count: "0 of 16",
      badgeLabel: "Sleep, no badge yet",
    });
  });
});

describe("the pictograms", () => {
  it("exist for every family of achievements", () => {
    expect(
      ACHIEVEMENT_FAMILIES.filter((family) => !hasPictogram(family)),
    ).toEqual([]);
    expect([...PICTOGRAM_FAMILIES].sort()).toEqual(
      [...ACHIEVEMENT_FAMILIES].sort(),
    );
  });
});
