import { describe, expect, it } from "vitest";
import { ACHIEVEMENT_CATEGORIES } from "../../domain/milestones/achievements/achievement.js";
import {
  MISSION_FAMILIES,
  MISSION_PERIODS,
} from "../../domain/milestones/missions/mission.js";
import { loadMissionCatalogueFile } from "../../infrastructure/milestones/mission-catalogue-file.js";
import { loadMilestonesConfiguration } from "../configuration/milestones-configuration.js";

describe("config/missions.json", () => {
  const catalogue = loadMissionCatalogueFile(
    loadMilestonesConfiguration({}).missionsCatalogPath,
  );

  it("holds 41 missions, 22 for a day and 19 for a week", () => {
    expect(catalogue.missions).toHaveLength(41);
    expect(
      MISSION_PERIODS.map(
        (period) =>
          catalogue.missions.filter((mission) => mission.period === period)
            .length,
      ),
    ).toEqual([22, 19]);
  });

  it("gives 25 coins for a full day and 100 for a full week", () => {
    expect(catalogue.bonus).toEqual({ day: 25, week: 100 });
  });

  it("uses every family and has weekly missions in every category", () => {
    expect(
      new Set(catalogue.missions.map((mission) => mission.family)),
    ).toEqual(new Set(MISSION_FAMILIES));
    expect(
      new Set(
        catalogue.missions
          .filter((mission) => mission.period === "week")
          .map((mission) => mission.category),
      ),
    ).toEqual(new Set(ACHIEVEMENT_CATEGORIES));
  });

  it("pays about 10 coins a day mission and 40 a week mission", () => {
    const coinsOf = (period: string) =>
      new Set(
        catalogue.missions
          .filter((mission) => mission.period === period)
          .map((mission) => mission.coins),
      );

    expect(coinsOf("day")).toEqual(new Set([10, 15]));
    expect(coinsOf("week")).toEqual(new Set([40, 50]));
  });

  it("derives six weekly amounts from the goals", () => {
    expect(
      catalogue.missions.flatMap((mission) =>
        mission.amount.kind === "goal" ? [mission.amount.goal] : [],
      ),
    ).toEqual([
      "weeklyGymSessions",
      "weeklyRunningKm",
      "weeklyEnglishEpisodes",
      "weeklyPagesRead",
      "weeklyOutings",
      "weeklyAlcoholFreeDays",
    ]);
  });
});
