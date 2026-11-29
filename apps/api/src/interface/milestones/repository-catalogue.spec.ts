import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_FAMILIES,
} from "../../domain/milestones/achievements/achievement.js";
import { loadCatalogueFile } from "../../infrastructure/milestones/catalogue-file.js";
import { loadMilestonesConfiguration } from "../configuration/milestones-configuration.js";

describe("the catalogue of the repository", () => {
  const catalogue = loadCatalogueFile(
    loadMilestonesConfiguration({}).catalogPath,
  );

  it("is valid and holds about 100 achievements, about 60 with five tiers", () => {
    const fiveTiers = catalogue.filter((entry) => entry.tiers.length === 5);

    expect(catalogue).toHaveLength(107);
    expect(fiveTiers).toHaveLength(67);
    expect(catalogue.length - fiveTiers.length).toBe(40);
  });

  it("covers every category and uses every family", () => {
    expect(new Set(catalogue.map((entry) => entry.category))).toEqual(
      new Set(ACHIEVEMENT_CATEGORIES),
    );
    expect(new Set(catalogue.map((entry) => entry.family))).toEqual(
      new Set(ACHIEVEMENT_FAMILIES),
    );
  });

  it("puts the dry birthday week around the birthday of the profile", () => {
    expect(
      catalogue.find((entry) => entry.id === "dry-birthday-week"),
    ).toMatchObject({
      family: "alcohol-free-periods",
      parameters: { period: "week", around: "birthday" },
      description:
        "The week of your birthday, all logged without alcohol. Set your birth date in your profile.",
    });
  });

  it("carries the entries of the draft catalogue that its rules allow", () => {
    const ids = catalogue.map((entry) => entry.id);

    expect(ids).toEqual(
      expect.arrayContaining([
        "alcohol-free-weekend",
        "alcohol-free-streak",
        "dry-friday-13",
        "holiday-run",
        "first-10k",
        "under-100",
      ]),
    );
  });
});
