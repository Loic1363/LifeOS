import { describe, expect, it } from "vitest";
import {
  STAGE_COUNT,
  levelAt,
  levelCostXp,
  levelProgress,
  nextStageAfter,
  stageAt,
  stageName,
  totalXpToReach,
} from "./levels.js";

describe("the level curve", () => {
  it("costs 250 times the level to go one level up", () => {
    expect(levelCostXp(1)).toBe(250);
    expect(levelCostXp(12)).toBe(3000);
    expect(levelCostXp(30)).toBe(7500);
  });

  it("needs 125 x L x (L - 1) in total to reach level L", () => {
    expect(totalXpToReach(1)).toBe(0);
    expect(totalXpToReach(4)).toBe(1500);
    expect(totalXpToReach(12)).toBe(16500);
    expect(totalXpToReach(25)).toBe(75000);
  });

  it("gives the level of a total, changing exactly at each threshold", () => {
    expect(levelAt(0)).toBe(1);
    expect(levelAt(249)).toBe(1);
    expect(levelAt(250)).toBe(2);
    expect(levelAt(16499)).toBe(11);
    expect(levelAt(16500)).toBe(12);
  });

  it("continues past level 25", () => {
    expect(levelAt(totalXpToReach(40))).toBe(40);
    expect(levelAt(totalXpToReach(41) - 1)).toBe(40);
  });
});

describe("the stages", () => {
  it("start at levels 1, 4, 8, 12, 16, 20 and 25", () => {
    expect(
      [1, 3, 4, 7, 8, 11, 12, 15, 16, 19, 20, 24, 25].map(stageAt),
    ).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7]);
  });

  it("stay at the seventh past level 25", () => {
    expect(stageAt(60)).toBe(STAGE_COUNT);
  });

  it("have a name each", () => {
    expect(stageName(1)).toBe("on all fours");
    expect(stageName(4)).toBe("gathering fruit");
    expect(stageName(7)).toBe("at a desk with a computer");
  });
});

describe("levelProgress", () => {
  it("splits a total into the level and what is left to the next", () => {
    expect(levelProgress(18840)).toEqual({
      level: 12,
      stage: 4,
      totalXp: 18840,
      xpIntoLevel: 2340,
      levelCostXp: 3000,
      xpToNextLevel: 660,
    });
  });

  it("starts at level 1 with nothing", () => {
    expect(levelProgress(0)).toMatchObject({
      level: 1,
      stage: 1,
      xpIntoLevel: 0,
      xpToNextLevel: 250,
    });
  });
});

describe("nextStageAfter", () => {
  it("gives the next stage, its level and the experience still needed", () => {
    expect(nextStageAfter(18840)).toEqual({
      stage: 5,
      level: 16,
      xpAway: 11160,
    });
  });

  it("gives nothing once the last stage is reached", () => {
    expect(nextStageAfter(totalXpToReach(25))).toBeNull();
  });
});
