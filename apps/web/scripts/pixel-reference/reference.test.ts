import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  BADGE_TIERS,
  EXPLORED_BADGE_CATEGORIES,
} from "../../src/ui/pixel/badges";
import {
  IDLE_FRAMES,
  STAGE_NUMBERS,
  WALK_FRAMES,
} from "../../src/ui/pixel/character";
import {
  REFERENCE_CATEGORIES,
  REFERENCE_LOOP_FRAMES,
  REFERENCE_STAGES,
  REFERENCE_TIERS,
  caseKey,
  referenceCases,
} from "./cases.ts";
import { digestOf } from "./digest.ts";
import {
  REFERENCE_PATH,
  type ReferenceDigests,
  referenceFile,
} from "./outputs.ts";
import { portRows } from "./port.ts";
import { loadExplorationTools } from "./tools.ts";

const WEB_APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const RESTING_COMBINATIONS = 7 * 3 * 3 * 3 * 3 * 2;
const WALK_CASES = 7 * 3 * 3 * 8;

const committed = readFileSync(resolve(WEB_APP_ROOT, REFERENCE_PATH), "utf8");
const reference = JSON.parse(committed) as ReferenceDigests;
const cases = referenceCases();

describe("the reference digests", () => {
  it("are what the exploration scripts draw", async () => {
    expect(committed).toBe(referenceFile(await loadExplorationTools()));
  });

  it("cover every stage and trait combination at rest and every walk", () => {
    const resting = cases.filter(
      (one) =>
        one.kind === "character" &&
        one.animation === "idle" &&
        one.frame === 0 &&
        one.traits.activity === 1,
    );
    const walks = cases.filter(
      (one) => one.kind === "character" && one.animation === "walk",
    );
    expect(new Set(resting.map(caseKey)).size).toBe(RESTING_COMBINATIONS);
    expect(new Set(walks.map(caseKey)).size).toBe(WALK_CASES);
    expect(cases.every((one) => caseKey(one) in reference)).toBe(true);
  });

  it("use the stages, frames, categories and tiers of the generator", () => {
    expect(REFERENCE_STAGES).toEqual(STAGE_NUMBERS);
    expect(REFERENCE_LOOP_FRAMES).toBe(IDLE_FRAMES);
    expect(REFERENCE_LOOP_FRAMES).toBe(WALK_FRAMES);
    expect(REFERENCE_CATEGORIES).toEqual(EXPLORED_BADGE_CATEGORIES);
    expect(REFERENCE_TIERS).toEqual(BADGE_TIERS);
  });
});

describe("the generator", () => {
  it("draws every reference case pixel for pixel", () => {
    const different = cases
      .filter((one) => digestOf(portRows(one)) !== reference[caseKey(one)])
      .map(caseKey);
    expect(different).toEqual([]);
  });
});
