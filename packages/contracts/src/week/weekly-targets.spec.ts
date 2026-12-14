import { describe, expect, it } from "vitest";
import {
  WEEKLY_TARGET_KEYS,
  weeklyTargetsResponseSchema,
} from "./weekly-targets.js";

const ANSWER = {
  isoWeek: "2026-W50",
  from: "2026-12-07",
  to: "2026-12-13",
  through: "2026-12-10",
  targets: [
    { key: "gym", amount: 1, target: 3 },
    { key: "englishEpisodes", amount: 2, target: 5 },
    { key: "reading", amount: 41, target: 100 },
    { key: "alcoholFreeDays", amount: 4, target: 0 },
    { key: "running", amount: 12.5, target: 20 },
  ],
  drinks: { count: 0, limit: 7 },
};

describe("weeklyTargetsResponseSchema", () => {
  it("accepts the targets of a week with the drinks against their maximum", () => {
    expect(weeklyTargetsResponseSchema.parse(ANSWER)).toEqual(ANSWER);
  });

  it("knows five targets, in the order they are shown", () => {
    expect(WEEKLY_TARGET_KEYS).toEqual([
      "gym",
      "englishEpisodes",
      "reading",
      "alcoholFreeDays",
      "running",
    ]);
  });

  it.each([
    [
      "an unknown target",
      { targets: [{ key: "words", amount: 1, target: 3 }] },
    ],
    ["a negative amount", { targets: [{ key: "gym", amount: -1, target: 3 }] }],
    ["a fractional drink count", { drinks: { count: 1.5, limit: 7 } }],
    ["a week that is not ISO", { isoWeek: "2026-50" }],
    ["an extra field", { level: 3 }],
  ])("refuses %s", (_, change) => {
    expect(
      weeklyTargetsResponseSchema.safeParse({ ...ANSWER, ...change }).success,
    ).toBe(false);
  });
});
