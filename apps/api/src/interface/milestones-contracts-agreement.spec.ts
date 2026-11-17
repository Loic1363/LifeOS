import {
  ACHIEVEMENT_CATEGORIES as CONTRACT_CATEGORIES,
  ACHIEVEMENT_FAMILIES as CONTRACT_FAMILIES,
  ACHIEVEMENT_TIERS as CONTRACT_TIERS,
  ACHIEVEMENT_TIER_XP,
  ARTWORK_FILE_EXTENSIONS,
  ARTWORK_FOLDERS as CONTRACT_ARTWORK_FOLDERS,
  CHARACTER_BADGES_SHOWN,
  CHARACTER_LEVEL_UPS_SHOWN,
  CHARACTER_STAGE_COUNT,
  CHARACTER_STAGE_FIRST_LEVELS,
  CHARACTER_TRAITS,
  CHARACTER_TRAIT_BEST_STATE,
  DAILY_XP_MAXIMUM as CONTRACT_DAILY_XP_MAXIMUM,
  LEVEL_COST_STEP_XP as CONTRACT_LEVEL_COST_STEP_XP,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_FAMILIES,
} from "../domain/milestones/achievements/achievement.js";
import { FAMILY_RULES } from "../domain/milestones/achievements/family-rules.js";
import {
  BADGES_SHOWN,
  LEVEL_UPS_SHOWN,
} from "../domain/milestones/character.js";
import {
  ACHIEVEMENT_TIERS,
  DAILY_XP_MAXIMUM,
  TIER_XP,
} from "../domain/milestones/experience.js";
import {
  LEVEL_COST_STEP_XP,
  STAGE_COUNT,
  STAGE_FIRST_LEVELS,
  STAGE_NAMES,
} from "../domain/milestones/levels.js";
import { TRAITS, TRAIT_BEST_STATE } from "../domain/milestones/traits/trait.js";
import {
  ARTWORK_FOLDERS,
  ARTWORK_MEDIA_TYPES,
} from "../infrastructure/milestones/folder-artwork-store.js";

describe("milestone contracts and domain", () => {
  it("name the same tiers with the same experience", () => {
    expect(CONTRACT_TIERS).toEqual(ACHIEVEMENT_TIERS);
    expect(ACHIEVEMENT_TIER_XP).toEqual(TIER_XP);
  });

  it("name the same categories and families, each family with a rule", () => {
    expect(CONTRACT_CATEGORIES).toEqual(ACHIEVEMENT_CATEGORIES);
    expect(CONTRACT_FAMILIES).toEqual(ACHIEVEMENT_FAMILIES);
    expect(Object.keys(FAMILY_RULES)).toEqual([...ACHIEVEMENT_FAMILIES]);
  });

  it("agree on the level curve, the stages and the daily maximum", () => {
    expect(CONTRACT_LEVEL_COST_STEP_XP).toBe(LEVEL_COST_STEP_XP);
    expect(CHARACTER_STAGE_COUNT).toBe(STAGE_COUNT);
    expect(CHARACTER_STAGE_FIRST_LEVELS).toEqual(STAGE_FIRST_LEVELS);
    expect(STAGE_NAMES).toHaveLength(CHARACTER_STAGE_COUNT);
    expect(CONTRACT_DAILY_XP_MAXIMUM).toBe(DAILY_XP_MAXIMUM);
  });

  it("name the same traits with the same best state", () => {
    expect(CHARACTER_TRAITS).toEqual(TRAITS);
    expect(CHARACTER_TRAIT_BEST_STATE).toEqual(TRAIT_BEST_STATE);
  });

  it("agree on what the character page lists and on the artwork folder", () => {
    expect(CHARACTER_LEVEL_UPS_SHOWN).toBe(LEVEL_UPS_SHOWN);
    expect(CHARACTER_BADGES_SHOWN).toBe(BADGES_SHOWN);
    expect(CONTRACT_ARTWORK_FOLDERS).toEqual(ARTWORK_FOLDERS);
    expect([...ARTWORK_FILE_EXTENSIONS]).toEqual(
      Object.keys(ARTWORK_MEDIA_TYPES),
    );
  });
});
